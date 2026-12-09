import { fireEvent } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import type { Settings } from "@/api";
import type { FakeApiOptions } from "@/test/fakeApi";
import { openSettings } from "@/test/renderApp";

const setSlider = (slider: HTMLElement, value: number) => fireEvent.change(slider, { target: { value: String(value) } });

const sliders: { label: RegExp; field: keyof Settings; initial: number }[] = [
  { label: /Card opacity/, field: "cardOpacity", initial: 100 },
  { label: /Card blur/, field: "cardBlur", initial: 0 },
];

describe.each(sliders)("$field slider", ({ label, field, initial }) => {
  test.each([
    ["no Background image", {}],
    ["a hidden Background image", { settings: { backgroundImageId: 7, backgroundEnabled: false }, backgroundImageIds: [7] }],
  ])("is an enabled Theme slider showing its percentage with %s", async (_, options: FakeApiOptions) => {
    const { drawer, openSection } = await openSettings({ ...options, settings: { ...options.settings, [field]: 60 } });
    await openSection("Theme");
    const slider = drawer.getByRole("slider", { name: label });
    expect(slider).toBeEnabled();
    expect(slider).toHaveValue("60");
    expect(drawer.getByText("60%")).toBeVisible();
  });

  test("is saved with Save and marks Theme as unsaved until Discard", async () => {
    const { api, user, drawer, openSection, save } = await openSettings();
    await openSection("Theme");
    const slider = drawer.getByRole("slider", { name: label });
    expect(slider).toHaveValue(String(initial));

    setSlider(slider, 30);
    expect(drawer.getByText("30%")).toBeVisible();
    expect(drawer.getByRole("button", { name: "Theme" })).toHaveAccessibleDescription("Unsaved changes");

    await user.click(drawer.getByRole("button", { name: "Discard" }));
    expect(slider).toHaveValue(String(initial));
    expect(drawer.getByRole("button", { name: "Theme" })).not.toHaveAccessibleDescription();

    setSlider(slider, 30);
    await save();
    expect(api.settingsUpdates).toEqual([{ [field]: 30 }]);
  });
});
