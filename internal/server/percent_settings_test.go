package server_test

import (
	"net/http"
	"testing"
)

type percentSetting struct {
	field string
	want  int
	get   func(settingsJSON) int
}

var percentSettings = []percentSetting{
	{"backgroundBlur", 0, func(s settingsJSON) int { return s.BackgroundBlur }},
	{"cardOpacity", 100, func(s settingsJSON) int { return s.CardOpacity }},
	{"cardBlur", 0, func(s settingsJSON) int { return s.CardBlur }},
}

func TestPercentSettingsDefaultAndAcceptZeroToHundred(t *testing.T) {
	for _, ps := range percentSettings {
		t.Run(ps.field, func(t *testing.T) { testPercentDefaultAndRange(t, ps) })
	}
}

func testPercentDefaultAndRange(t *testing.T, ps percentSetting) {
	ts, _, provider := startApp(t)
	alice := signInAs(t, ts, provider, "sub-alice", "Alice")
	bob := signInAs(t, ts, provider, "sub-bob", "Bob")
	if got := ps.get(alice.startpage().Settings); got != ps.want {
		t.Fatalf("new User %s = %d, want %d", ps.field, got, ps.want)
	}

	for _, value := range []int{100, 0, 40} {
		if status := alice.patchSettings(map[string]any{ps.field: value}); status != http.StatusNoContent {
			t.Fatalf("save %d: status %d, want 204", value, status)
		}
		if got := ps.get(alice.startpage().Settings); got != value {
			t.Errorf("%s = %d, want %d", ps.field, got, value)
		}
	}
	alice.patchSettings(map[string]any{"showNameInGreeting": true})
	if got := ps.get(alice.startpage().Settings); got != 40 {
		t.Errorf("another Setting changed %s to %d", ps.field, got)
	}
	if got := ps.get(bob.startpage().Settings); got != ps.want {
		t.Errorf("bob's %s = %d, want %d", ps.field, got, ps.want)
	}
}

func TestInvalidPercentSettingsAreRejectedAndSaveNothing(t *testing.T) {
	for _, ps := range percentSettings {
		t.Run(ps.field, func(t *testing.T) { testInvalidPercentRejected(t, ps) })
	}
}

func testInvalidPercentRejected(t *testing.T, ps percentSetting) {
	b, _ := signedIn(t)
	b.patchSettings(map[string]any{ps.field: 25})

	for name, blur := range map[string]any{"negative": -1, "over 100": 101, "huge": 1 << 40, "fraction": 1.5, "text": "50", "null": nil} {
		if status := b.patchSettings(map[string]any{ps.field: blur}); status != http.StatusBadRequest {
			t.Errorf("%s: status %d, want 400", name, status)
		}
	}
	if status := b.patchSettings(map[string]any{ps.field: 101, "showNameInGreeting": true}); status != http.StatusBadRequest {
		t.Errorf("mixed update: status %d, want 400", status)
	}
	got := b.startpage().Settings
	if ps.get(got) != 25 || got.ShowNameInGreeting {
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

func TestSavingAnotherSettingFirstKeepsCardOpacityAtFull(t *testing.T) {
	b, _ := signedIn(t)
	b.patchSettings(map[string]any{"showNameInGreeting": true})
	if got := b.startpage().Settings.CardOpacity; got != 100 {
		t.Errorf("cardOpacity = %d, want 100", got)
	}
}
