package server_test

import (
	"net/http"
	"testing"
)

func TestBackgroundImageBlurDefaultsToNoneAndAcceptsZeroToHundred(t *testing.T) {
	ts, _, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	if got := alice.startpage().Settings.BackgroundBlur; got != 0 {
		t.Fatalf("new User backgroundBlur = %d, want 0", got)
	}

	for _, blur := range []int{100, 0, 40} {
		if status := alice.patchSettings(map[string]any{"backgroundBlur": blur}); status != http.StatusNoContent {
			t.Fatalf("save %d: status %d, want 204", blur, status)
		}
		if got := alice.startpage().Settings.BackgroundBlur; got != blur {
			t.Errorf("backgroundBlur = %d, want %d", got, blur)
		}
	}
	alice.patchSettings(map[string]any{"showNameInGreeting": true})
	if got := alice.startpage().Settings.BackgroundBlur; got != 40 {
		t.Errorf("another Setting changed backgroundBlur to %d", got)
	}
	if got := bob.startpage().Settings.BackgroundBlur; got != 0 {
		t.Errorf("bob's backgroundBlur = %d, want 0", got)
	}
}

func TestInvalidBackgroundImageBlurIsRejectedAndSavesNothing(t *testing.T) {
	b, _ := signedIn(t)
	b.patchSettings(map[string]any{"backgroundBlur": 25})

	for name, blur := range map[string]any{"negative": -1, "over 100": 101, "huge": 1 << 40, "fraction": 1.5, "text": "50", "null": nil} {
		if status := b.patchSettings(map[string]any{"backgroundBlur": blur}); status != http.StatusBadRequest {
			t.Errorf("%s: status %d, want 400", name, status)
		}
	}
	if status := b.patchSettings(map[string]any{"backgroundBlur": 101, "showNameInGreeting": true}); status != http.StatusBadRequest {
		t.Errorf("mixed update: status %d, want 400", status)
	}
	got := b.startpage().Settings
	if got.BackgroundBlur != 25 || got.ShowNameInGreeting {
		t.Errorf("rejected updates changed settings: %+v", got)
	}
}

func TestTurningTheBackgroundImageOffKeepsTheCurrentImage(t *testing.T) {
	b, _ := signedIn(t)
	if !b.startpage().Settings.BackgroundEnabled {
		t.Fatal("new User backgroundEnabled = false, want true")
	}
	_, id := b.upload(webpBytes, webpBytes)
	b.patchSettings(map[string]any{"backgroundImageId": id})

	for _, enabled := range []bool{false, true} {
		if status := b.patchSettings(map[string]any{"backgroundEnabled": enabled}); status != http.StatusNoContent {
			t.Fatalf("save %t: status %d, want 204", enabled, status)
		}
		b.patchSettings(map[string]any{"showNameInGreeting": true})
		got := b.startpage().Settings
		if got.BackgroundEnabled != enabled || got.BackgroundImageID == nil || *got.BackgroundImageID != id {
			t.Errorf("settings = %+v, want enabled %t with image %d", got, enabled, id)
		}
		if resp, _ := b.do(http.MethodGet, imagePath(id), nil); resp.StatusCode != http.StatusOK {
			t.Errorf("image: status %d, want 200", resp.StatusCode)
		}
	}
}

func TestCardOpacityDefaultsToFullAndAcceptsZeroToHundred(t *testing.T) {
	ts, _, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	if got := alice.startpage().Settings.CardOpacity; got != 100 {
		t.Fatalf("new User cardOpacity = %d, want 100", got)
	}

	for _, opacity := range []int{0, 100, 40} {
		if status := alice.patchSettings(map[string]any{"cardOpacity": opacity}); status != http.StatusNoContent {
			t.Fatalf("save %d: status %d, want 204", opacity, status)
		}
		if got := alice.startpage().Settings.CardOpacity; got != opacity {
			t.Errorf("cardOpacity = %d, want %d", got, opacity)
		}
	}
	alice.patchSettings(map[string]any{"showNameInGreeting": true})
	if got := alice.startpage().Settings.CardOpacity; got != 40 {
		t.Errorf("another Setting changed cardOpacity to %d", got)
	}
	if got := bob.startpage().Settings.CardOpacity; got != 100 {
		t.Errorf("bob's cardOpacity = %d, want 100", got)
	}
}

func TestSavingAnotherSettingFirstKeepsCardOpacityAtFull(t *testing.T) {
	b, _ := signedIn(t)
	b.patchSettings(map[string]any{"showNameInGreeting": true})
	if got := b.startpage().Settings.CardOpacity; got != 100 {
		t.Errorf("cardOpacity = %d, want 100", got)
	}
}

func TestInvalidCardOpacityIsRejectedAndSavesNothing(t *testing.T) {
	b, _ := signedIn(t)
	b.patchSettings(map[string]any{"cardOpacity": 25})

	for name, opacity := range map[string]any{"negative": -1, "over 100": 101, "huge": 1 << 40, "fraction": 1.5, "text": "50", "null": nil} {
		if status := b.patchSettings(map[string]any{"cardOpacity": opacity}); status != http.StatusBadRequest {
			t.Errorf("%s: status %d, want 400", name, status)
		}
	}
	if status := b.patchSettings(map[string]any{"cardOpacity": 101, "showNameInGreeting": true}); status != http.StatusBadRequest {
		t.Errorf("mixed update: status %d, want 400", status)
	}
	got := b.startpage().Settings
	if got.CardOpacity != 25 || got.ShowNameInGreeting {
		t.Errorf("rejected updates changed settings: %+v", got)
	}
}
