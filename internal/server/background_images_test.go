package server_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"slices"
	"sync"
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

func (b *browser) keptImages() []int64 {
	b.t.Helper()
	ids := []int64{}
	for _, image := range b.startpage().BackgroundImages {
		ids = append(ids, image.ID)
	}
	return ids
}

func (b *browser) uploadImage() int64 {
	b.t.Helper()
	status, id := b.upload(webpBytes, webpBytes)
	if status != http.StatusCreated {
		b.t.Fatalf("upload status %d, want 201", status)
	}
	return id
}

func assertKept(t *testing.T, b *browser, want ...int64) {
	t.Helper()
	if got := b.keptImages(); !slices.Equal(got, want) {
		t.Errorf("kept images = %v, want %v", got, want)
	}
}

func TestStartpageListsOnlyTheUsersKeptImagesNewestFirst(t *testing.T) {
	ts, _, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	assertKept(t, alice)

	first, second := alice.uploadImage(), alice.uploadImage()

	assertKept(t, alice, second, first)
	assertKept(t, bob)
}

func (b *browser) deleteImage(id int64) int {
	b.t.Helper()
	resp, _ := b.do(http.MethodDelete, imagePath(id), nil)
	return resp.StatusCode
}

func TestDeletingAnImageIsPermanent(t *testing.T) {
	b, dbURL := signedIn(t)
	first, second := b.uploadImage(), b.uploadImage()
	b.patchSettings(map[string]any{"backgroundImageId": first})

	if status := b.deleteImage(second); status != http.StatusNoContent {
		t.Fatalf("delete status %d, want 204", status)
	}

	assertKept(t, b, first)
	for _, path := range []string{imagePath(second), imagePath(second) + "/thumbnail"} {
		if resp, _ := b.do(http.MethodGet, path, nil); resp.StatusCode != http.StatusNotFound {
			t.Errorf("%s: status %d, want 404", path, resp.StatusCode)
		}
	}
	if got := queryInt(t, dbURL, "SELECT count(*) FROM background_images"); got != 1 {
		t.Errorf("stored images = %d, want 1", got)
	}
	if got := b.startpage().Settings.BackgroundImageID; got == nil || *got != first {
		t.Errorf("backgroundImageId = %v, want %d", got, first)
	}
	if status := b.deleteImage(second); status != http.StatusNotFound {
		t.Errorf("deleting again: status %d, want 404", status)
	}
}

func TestDeletingTheCurrentImageLeavesNoBackgroundImage(t *testing.T) {
	b, _ := signedIn(t)
	first, second := b.uploadImage(), b.uploadImage()
	b.patchSettings(map[string]any{"backgroundImageId": second, "backgroundBlur": 30})

	b.deleteImage(second)

	got := b.startpage().Settings
	if got.BackgroundImageID != nil || got.BackgroundBlur != 30 || !got.BackgroundEnabled {
		t.Errorf("settings = %+v, want no image with blur and on/off kept", got)
	}
	assertKept(t, b, first)
}

func TestAUserCannotDeleteAnotherUsersImage(t *testing.T) {
	ts, _, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	id := alice.uploadImage()

	if status := newBrowser(t, ts).deleteImage(id); status != http.StatusUnauthorized {
		t.Errorf("anonymous delete: status %d, want 401", status)
	}
	if status := bob.deleteImage(id); status != http.StatusNotFound {
		t.Errorf("bob delete: status %d, want 404", status)
	}
	assertKept(t, alice, id)
}

func (b *browser) uploadImages(n int) []int64 {
	b.t.Helper()
	ids := make([]int64, n)
	for i := range ids {
		ids[i] = b.uploadImage()
	}
	return ids
}

func TestASixthUploadEvictsTheLeastRecentlyUploadedImage(t *testing.T) {
	ts, dbURL, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	bobs := bob.uploadImage()
	ids := alice.uploadImages(5)
	assertKept(t, alice, ids[4], ids[3], ids[2], ids[1], ids[0])

	sixth := alice.uploadImage()

	assertKept(t, alice, sixth, ids[4], ids[3], ids[2], ids[1])
	assertKept(t, bob, bobs)
	if got := queryInt(t, dbURL, "SELECT count(*) FROM background_images WHERE id = $1", ids[0]); got != 0 {
		t.Error("evicted image is still stored")
	}
}

func TestSavingAnImageAsCurrentCountsAsUsingIt(t *testing.T) {
	b, _ := signedIn(t)
	ids := b.uploadImages(5)
	b.patchSettings(map[string]any{"backgroundImageId": ids[0]})
	b.patchSettings(map[string]any{"backgroundImageId": ids[4]})

	sixth := b.uploadImage()

	assertKept(t, b, sixth, ids[4], ids[3], ids[2], ids[0])
}

func TestTheCurrentImageIsNeverEvicted(t *testing.T) {
	b, _ := signedIn(t)
	current := b.uploadImage()
	b.patchSettings(map[string]any{"backgroundImageId": current, "backgroundEnabled": false})

	ids := b.uploadImages(6)

	assertKept(t, b, ids[5], ids[4], ids[3], ids[2], current)
	if got := b.startpage().Settings.BackgroundImageID; got == nil || *got != current {
		t.Errorf("backgroundImageId = %v, want %d", got, current)
	}
}

func TestAnUploadTrimsExcessImagesAccumulatedBeforeTheLimit(t *testing.T) {
	b, dbURL := signedIn(t)
	ids := b.uploadImages(5)
	execSQL(t, dbURL, `INSERT INTO background_images (user_id, content_type, image, thumbnail, last_used_at)
		SELECT user_id, content_type, image, thumbnail, now() - interval '1 day'
		FROM background_images, generate_series(1, 3) WHERE id = $1`, ids[0])

	latest := b.uploadImage()

	assertKept(t, b, latest, ids[4], ids[3], ids[2], ids[1])
}

func TestConcurrentUploadsKeepAtMostFiveImages(t *testing.T) {
	b, dbURL := signedIn(t)
	b.uploadImages(5)

	var wg sync.WaitGroup
	for range 8 {
		wg.Go(func() {
			if status, _ := b.upload(webpBytes, webpBytes); status != http.StatusCreated {
				t.Errorf("upload status %d, want 201", status)
			}
		})
	}
	wg.Wait()

	if got := queryInt(t, dbURL, "SELECT count(*) FROM background_images"); got != 5 {
		t.Errorf("stored images = %d, want 5", got)
	}
}
