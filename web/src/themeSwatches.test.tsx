import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

const appliedCard = () => document.documentElement.style.getPropertyValue("--card");
const appliedBackground = () => document.documentElement.style.getPropertyValue("--background");

test("choosing a Theme swatch previews it live and saves it", async () => {
  const { api, user, drawer, openSection, save } = await openSettings({ themeNames: ["light", "dark", "tokyo-night"] });
  await openSection("Theme");
  expect(drawer.getByRole("radio", { name: "System" })).toBeChecked();

  await user.click(drawer.getByRole("radio", { name: "Tokyo Night" }));

  expect(drawer.getByRole("radio", { name: "Tokyo Night" })).toBeChecked();
  expect(drawer.getByRole("radio", { name: "System" })).not.toBeChecked();
  expect(appliedBackground()).toBe(api.themes[2].background);
  expect(appliedCard()).toBe(api.themes[2].card);
  await save();
  expect(api.settingsUpdates).toEqual([{ themeId: 3 }]);
});

test("choosing System goes back to following the browser", async () => {
  const { api, user, drawer, openSection, save } = await openSettings({ settings: { themeId: 2 } });
  await openSection("Theme");
  expect(drawer.getByRole("radio", { name: "Dark" })).toBeChecked();

  await user.click(drawer.getByRole("radio", { name: "System" }));

  expect(drawer.getByRole("radio", { name: "System" })).toBeChecked();
  expect(appliedBackground()).toBe(api.themes[0].background);
  await save();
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
