import { describe, expect, it } from "vitest";
import { changedSettings, withoutImage, withSelectedImage } from "./settings";

const saved = { searchEngine: "https://duckduckgo.com/?q=", showNameInGreeting: false, calendarLink: "", searchPlaceholder: "Search...", themeId: null, showWeather: false, detailedWeather: false, backgroundImageId: null, backgroundEnabled: true, backgroundBlur: 0, cardOpacity: 100, cardBlur: 0, capitaliseAppNames: false };

describe("changedSettings", () => {
  it("is empty when nothing changed", () => {
    expect(changedSettings(saved, { ...saved })).toEqual({});
  });

  it("includes the Theme when it changed", () => {
    expect(changedSettings(saved, { ...saved, themeId: 3 })).toEqual({ themeId: 3 });
  });

  it("includes null when returning to System", () => {
    expect(changedSettings({ ...saved, themeId: 3 }, { ...saved, themeId: null })).toEqual({ themeId: null });
  });

  it("includes only the search placeholder when only it changed", () => {
    expect(changedSettings(saved, { ...saved, searchPlaceholder: "Find..." })).toEqual({ searchPlaceholder: "Find..." });
  });

  it("includes the Background image when it changed", () => {
    expect(changedSettings(saved, { ...saved, backgroundImageId: 7 })).toEqual({ backgroundImageId: 7 });
  });

  it("includes the Background image being turned off or blurred", () => {
    expect(changedSettings(saved, { ...saved, backgroundEnabled: false })).toEqual({ backgroundEnabled: false });
    expect(changedSettings(saved, { ...saved, backgroundBlur: 40 })).toEqual({ backgroundBlur: 40 });
  });
});

describe("withSelectedImage", () => {
  it("selects the image and turns the Background image on, keeping the blur", () => {
    const off = { ...saved, backgroundEnabled: false, backgroundBlur: 40 };
    expect(withSelectedImage(off, 7)).toEqual({ ...off, backgroundImageId: 7, backgroundEnabled: true });
  });
});

describe("withoutImage", () => {
  const selected = { ...saved, backgroundImageId: 7, backgroundBlur: 40 };

  it("clears the selection when the selected image is deleted", () => {
    expect(withoutImage(selected, 7)).toEqual({ ...selected, backgroundImageId: null });
  });

  it("keeps the selection when another image is deleted", () => {
    expect(withoutImage(selected, 8)).toEqual(selected);
  });
});
