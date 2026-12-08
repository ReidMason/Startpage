import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

const appliedBackground = () => document.documentElement.style.getPropertyValue("--background");

test("choosing a Theme swatch previews it live and saves it", async () => {
  const { api, user, drawer, openSection } = await openSettings({ themeNames: ["light", "dark", "tokyo-night"] });
  await openSection("Theme");
  expect(drawer.getByRole("radio", { name: "System" })).toBeChecked();

  await user.click(drawer.getByRole("radio", { name: "Tokyo Night" }));

  expect(drawer.getByRole("radio", { name: "Tokyo Night" })).toBeChecked();
  expect(drawer.getByRole("radio", { name: "System" })).not.toBeChecked();
  expect(appliedBackground()).toBe(api.themes[2].background);
  await user.click(drawer.getByRole("button", { name: "Save" }));
  await drawer.findByRole("button", { name: "Close" });
  expect(api.settingsUpdates).toEqual([{ themeId: 3 }]);
});

test("choosing System goes back to following the browser", async () => {
  const { api, user, drawer, openSection } = await openSettings({ settings: { themeId: 2 } });
  await openSection("Theme");
  expect(drawer.getByRole("radio", { name: "Dark" })).toBeChecked();

  await user.click(drawer.getByRole("radio", { name: "System" }));

  expect(drawer.getByRole("radio", { name: "System" })).toBeChecked();
  expect(appliedBackground()).toBe(api.themes[0].background);
  await user.click(drawer.getByRole("button", { name: "Save" }));
  await drawer.findByRole("button", { name: "Close" });
  expect(api.settingsUpdates).toEqual([{ themeId: null }]);
});

test("Theme swatches are keyboard operable", async () => {
  const { user, drawer, openSection } = await openSettings();
  await openSection("Theme");

  drawer.getByRole("button", { name: "Greeting" }).focus();
  await user.tab();
  expect(drawer.getByRole("radio", { name: "System" })).toHaveFocus();
  await user.keyboard("{ArrowRight}");

  expect(drawer.getByRole("radio", { name: "Light" })).toHaveFocus();
  expect(drawer.getByRole("radio", { name: "Light" })).toBeChecked();
});
