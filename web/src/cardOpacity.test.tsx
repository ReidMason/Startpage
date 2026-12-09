import { fireEvent } from "@testing-library/react";
import { expect, test } from "vitest";

import type { FakeApiOptions } from "@/test/fakeApi";
import { openSettings } from "@/test/renderApp";

const setSlider = (slider: HTMLElement, value: number) => fireEvent.change(slider, { target: { value: String(value) } });

test.each([
  ["no Background image", {}],
  ["a hidden Background image", { settings: { backgroundImageId: 7, backgroundEnabled: false }, backgroundImageIds: [7] }],
])("Card opacity is an enabled Theme slider showing its percentage with %s", async (_, options: FakeApiOptions) => {
  const { drawer, openSection } = await openSettings({ ...options, settings: { ...options.settings, cardOpacity: 60 } });
  await openSection("Theme");
  const slider = drawer.getByRole("slider", { name: /Card opacity/ });
  expect(slider).toBeEnabled();
  expect(slider).toHaveValue("60");
  expect(drawer.getByText("60%")).toBeVisible();
});

test("Card opacity is saved with Save and marks Theme as unsaved until Discard", async () => {
  const { api, user, drawer, openSection, save } = await openSettings();
  await openSection("Theme");
  const slider = drawer.getByRole("slider", { name: /Card opacity/ });
  expect(slider).toHaveValue("100");

  setSlider(slider, 30);
  expect(drawer.getByText("30%")).toBeVisible();
  expect(drawer.getByRole("button", { name: "Theme" })).toHaveAccessibleDescription("Unsaved changes");

  await user.click(drawer.getByRole("button", { name: "Discard" }));
  expect(slider).toHaveValue("100");
  expect(drawer.getByRole("button", { name: "Theme" })).not.toHaveAccessibleDescription();

  setSlider(slider, 30);
  await save();
  expect(api.settingsUpdates).toEqual([{ cardOpacity: 30 }]);
});
