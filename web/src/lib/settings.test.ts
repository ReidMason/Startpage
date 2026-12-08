import { describe, expect, it } from "vitest";
import { changedSettings, withUploadedImage } from "./settings";

const saved = { searchEngine: "https://duckduckgo.com/?q=", showNameInGreeting: false, searchPlaceholder: "Search...", themeId: null, backgroundImageId: null, backgroundEnabled: true, backgroundBlur: 0 };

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

describe("withUploadedImage", () => {
  it("selects the upload and turns the background on, keeping the blur", () => {
    const off = { ...saved, backgroundEnabled: false, backgroundBlur: 40 };
    expect(withUploadedImage(off, 7)).toEqual({ ...off, backgroundImageId: 7, backgroundEnabled: true });
  });
});
