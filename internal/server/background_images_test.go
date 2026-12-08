package server_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"testing"
)

var (
	jpegBytes = []byte("\xff\xd8\xff\xe0 jpeg picture")
	pngBytes  = []byte("\x89PNG\r\n\x1a\n png picture")
	webpBytes = []byte("RIFF\x00\x00\x00\x00WEBPVP8 webp picture")
)

func (b *browser) upload(image, thumbnail []byte) (int, int64) {
	b.t.Helper()
	var body bytes.Buffer
	form := multipart.NewWriter(&body)
	for _, part := range []struct {
		name string
		data []byte
	}{{"image", image}, {"thumbnail", thumbnail}} {
		if part.data == nil {
			continue
		}
		w, err := form.CreateFormFile(part.name, part.name+".webp")
		if err != nil {
			b.t.Fatal(err)
		}
		_, _ = w.Write(part.data)
	}
	if err := form.Close(); err != nil {
		b.t.Fatal(err)
	}
	req, _ := http.NewRequest(http.MethodPost, b.app.URL+"/api/background-images", &body)
	req.Header.Set("Content-Type", form.FormDataContentType())
	for _, c := range b.cookies {
		req.AddCookie(c)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		b.t.Fatal(err)
	}
	defer resp.Body.Close()
	data, _ := io.ReadAll(resp.Body)
	var created struct {
		ID int64 `json:"id"`
	}
	_ = json.Unmarshal(data, &created)
	return resp.StatusCode, created.ID
}

func imagePath(id int64) string { return fmt.Sprintf("/api/background-images/%d", id) }

func TestUploadedImageAndThumbnailAreServedWithPrivateImmutableCaching(t *testing.T) {
	b, _ := signedIn(t)

	status, id := b.upload(pngBytes, jpegBytes)
	if status != http.StatusCreated {
		t.Fatalf("upload status %d, want 201", status)
	}
	for path, want := range map[string]struct {
		contentType string
		data        []byte
	}{
		imagePath(id):                {"image/png", pngBytes},
		imagePath(id) + "/thumbnail": {"image/jpeg", jpegBytes},
	} {
		resp, data := b.do(http.MethodGet, path, nil)
		if resp.StatusCode != http.StatusOK || !bytes.Equal(data, want.data) {
			t.Errorf("%s: status %d, body %q", path, resp.StatusCode, data)
		}
		if got := resp.Header.Get("Content-Type"); got != want.contentType {
			t.Errorf("%s: Content-Type = %q, want %q", path, got, want.contentType)
		}
		if got := resp.Header.Get("Cache-Control"); got != "private, max-age=31536000, immutable" {
			t.Errorf("%s: Cache-Control = %q", path, got)
		}
		if got := resp.Header.Get("X-Content-Type-Options"); got != "nosniff" {
			t.Errorf("%s: X-Content-Type-Options = %q", path, got)
		}
	}
}

func padded(header []byte, size int) []byte {
	return append(bytes.Clone(header), make([]byte, size-len(header))...)
}

func TestImagesAreJudgedByContentAndSizeAndRejectionsStoreNothing(t *testing.T) {
	b, dbURL := signedIn(t)
	const mb, kb = 1 << 20, 1 << 10

	for name, tc := range map[string]struct {
		image, thumbnail []byte
		want             int
	}{
		"gif named .webp":     {[]byte("GIF89a picture"), webpBytes, http.StatusUnsupportedMediaType},
		"text":                {[]byte("hello"), webpBytes, http.StatusUnsupportedMediaType},
		"svg":                 {[]byte("<svg xmlns='http://www.w3.org/2000/svg'/>"), webpBytes, http.StatusUnsupportedMediaType},
		"empty image":         {[]byte{}, webpBytes, http.StatusUnsupportedMediaType},
		"bad thumbnail":       {webpBytes, []byte("<html>"), http.StatusUnsupportedMediaType},
		"image over 5 MB":     {padded(webpBytes, 5*mb+1), webpBytes, http.StatusRequestEntityTooLarge},
		"body far over limit": {padded(webpBytes, 20*mb), webpBytes, http.StatusRequestEntityTooLarge},
		"large thumbnail":     {webpBytes, padded(webpBytes, 256*kb+1), http.StatusRequestEntityTooLarge},
		"no image":            {nil, webpBytes, http.StatusBadRequest},
		"no thumbnail":        {webpBytes, nil, http.StatusBadRequest},
	} {
		if status, _ := b.upload(tc.image, tc.thumbnail); status != tc.want {
			t.Errorf("%s: status %d, want %d", name, status, tc.want)
		}
	}
	if got := queryInt(t, dbURL, "SELECT count(*) FROM background_images"); got != 0 {
		t.Errorf("rejected uploads stored %d images", got)
	}

	for name, image := range map[string][]byte{"jpeg": jpegBytes, "png": pngBytes, "webp": webpBytes, "exactly 5 MB": padded(webpBytes, 5*mb)} {
		if status, _ := b.upload(image, padded(webpBytes, 256*kb)); status != http.StatusCreated {
			t.Errorf("%s: status %d, want 201", name, status)
		}
	}
}

func TestBackgroundImagesRequireSignInAndArePrivateToTheirOwner(t *testing.T) {
	ts, _, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	_, id := alice.upload(webpBytes, webpBytes)

	anonymous := newBrowser(t, ts)
	if status, _ := anonymous.upload(webpBytes, webpBytes); status != http.StatusUnauthorized {
		t.Errorf("anonymous upload: status %d, want 401", status)
	}
	for _, path := range []string{imagePath(id), imagePath(id) + "/thumbnail"} {
		if resp, _ := anonymous.do(http.MethodGet, path, nil); resp.StatusCode != http.StatusUnauthorized {
			t.Errorf("anonymous %s: status %d, want 401", path, resp.StatusCode)
		}
		resp, _ := bob.do(http.MethodGet, path, nil)
		if resp.StatusCode != http.StatusNotFound || resp.Header.Get("Cache-Control") != "" {
			t.Errorf("bob %s: status %d, Cache-Control %q, want uncached 404", path, resp.StatusCode, resp.Header.Get("Cache-Control"))
		}
	}
	if status := bob.patchSettings(map[string]any{"backgroundImageId": id}); status != http.StatusBadRequest {
		t.Errorf("bob selecting alice's image: status %d, want 400", status)
	}
	if got := bob.startpage().Settings.BackgroundImageID; got != nil {
		t.Errorf("bob's backgroundImageId = %d, want null", *got)
	}
}

func TestUploadedImageBecomesCurrentOnlyWhenSaved(t *testing.T) {
	b, _ := signedIn(t)
	if got := b.startpage().Settings.BackgroundImageID; got != nil {
		t.Fatalf("new User backgroundImageId = %d, want null", *got)
	}

	_, first := b.upload(webpBytes, webpBytes)
	if got := b.startpage().Settings.BackgroundImageID; got != nil {
		t.Errorf("upload alone set backgroundImageId = %d", *got)
	}
	if status := b.patchSettings(map[string]any{"backgroundImageId": first}); status != http.StatusNoContent {
		t.Fatalf("save status %d, want 204", status)
	}
	b.upload(pngBytes, webpBytes)
	b.upload([]byte("nope"), webpBytes)
	b.patchSettings(map[string]any{"showNameInGreeting": true})
	if got := b.startpage().Settings.BackgroundImageID; got == nil || *got != first {
		t.Errorf("backgroundImageId = %v, want %d", got, first)
	}

	if status := b.patchSettings(map[string]any{"backgroundImageId": 999999}); status != http.StatusBadRequest {
		t.Errorf("unknown image: status %d, want 400", status)
	}
	if status := b.patchSettings(map[string]any{"backgroundImageId": nil}); status != http.StatusNoContent {
		t.Fatalf("clear status %d, want 204", status)
	}
	if got := b.startpage().Settings.BackgroundImageID; got != nil {
		t.Errorf("after clearing backgroundImageId = %d, want null", *got)
	}
}
