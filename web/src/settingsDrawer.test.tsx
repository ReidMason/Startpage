import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

test("the drawer opens on the Search section", async () => {
  const { drawer } = await openSettings();

  expect(drawer.getByRole("button", { name: "Search" })).toHaveAttribute("aria-current", "true");
  expect(drawer.getByRole("heading", { name: "Search" })).toBeVisible();
  expect(drawer.getByRole("textbox", { name: "Search placeholder" })).toBeVisible();
  expect(drawer.queryByRole("combobox", { name: "Theme" })).not.toBeInTheDocument();
  expect(drawer.queryByRole("switch")).not.toBeInTheDocument();
});

test("switching Settings sections keeps the draft and sends nothing", async () => {
  const { api, user, drawer, openSection } = await openSettings();

  await user.type(drawer.getByRole("textbox", { name: "Search placeholder" }), " the web");
  await openSection("Greeting");
  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  await openSection("Search");

  expect(drawer.getByRole("textbox", { name: "Search placeholder" })).toHaveValue("Search... the web");
  await openSection("Greeting");
  expect(drawer.getByRole("switch", { name: "Show weather" })).toBeChecked();
  expect(api.settingsUpdates).toEqual([]);
});

test("Save sends the changes from every Settings section at once", async () => {
  const { api, user, drawer, openSection } = await openSettings({ backgroundImageIds: [7] });

  await user.click(drawer.getByRole("button", { name: "DuckDuckGo" }));
  await openSection("Theme");
  await user.selectOptions(drawer.getByRole("combobox", { name: "Theme" }), "Dark");
  await openSection("Background");
  await user.click(drawer.getByRole("button", { name: "Previous images (1)" }));
  await user.click(drawer.getByRole("button", { name: "Use image 1" }));
  await openSection("Greeting");
  await user.click(drawer.getByRole("switch", { name: "Show name in greeting" }));
  await user.click(drawer.getByRole("button", { name: "Save" }));

  expect(await drawer.findByRole("button", { name: "Close" })).toBeEnabled();
  expect(drawer.getByRole("button", { name: "Save" })).toBeDisabled();
  expect(api.settingsUpdates).toEqual([
    {
      searchEngine: "https://duckduckgo.com/?q=",
      themeId: 2,
      backgroundImageId: 7,
      backgroundEnabled: true,
      showNameInGreeting: true,
    },
  ]);
});

test("Discard reverts the changes from every Settings section", async () => {
  const { api, user, drawer, openSection } = await openSettings();

  await user.type(drawer.getByRole("textbox", { name: "Search placeholder" }), " the web");
  await openSection("Theme");
  await user.selectOptions(drawer.getByRole("combobox", { name: "Theme" }), "Dark");
  await openSection("Greeting");
  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  await user.click(drawer.getByRole("button", { name: "Discard" }));

  expect(drawer.getByRole("switch", { name: "Show weather" })).not.toBeChecked();
  await openSection("Theme");
  expect(drawer.getByRole("combobox", { name: "Theme" })).toHaveDisplayValue("System");
  await openSection("Search");
  expect(drawer.getByRole("textbox", { name: "Search placeholder" })).toHaveValue("Search...");
  expect(api.settingsUpdates).toEqual([]);
});

test("an uploaded Background image stays in the draft across Settings sections", async () => {
  const { api, user, drawer, openSection } = await openSettings();

  await openSection("Background");
  await user.upload(drawer.getByLabelText("Background image"), new File(["x"], "hill.png", { type: "image/png" }));
  expect(await drawer.findByRole("img", { name: "Current Background image" })).toBeVisible();
  await openSection("Search");
  await user.click(drawer.getByRole("button", { name: "Save" }));

  await drawer.findByRole("button", { name: "Close" });
  expect(api.settingsUpdates).toEqual([{ backgroundImageId: 1, backgroundEnabled: true }]);
});

test("Close leaves edit mode, and the drawer reopens on Search", async () => {
  const { user, drawer, openSection } = await openSettings();

  await openSection("Greeting");
  await user.click(drawer.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("complementary", { name: "Settings" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(screen.getByRole("heading", { name: "Search" })).toBeVisible();
});

test("the rail is keyboard operable", async () => {
  const { user, drawer } = await openSettings();

  drawer.getByRole("button", { name: "Search" }).focus();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(drawer.getByRole("heading", { name: "Theme" })).toBeVisible();

  await user.tab();
  await user.keyboard(" ");
  expect(drawer.getByRole("heading", { name: "Background" })).toBeVisible();
});
