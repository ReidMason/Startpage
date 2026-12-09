import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

const address = { name: "Search engine address" };

test("choosing a preset Search engine hides the address field", async () => {
  const { api, user, drawer, save } = await openSettings({ settings: { searchEngine: "https://example.com/?q=" } });

  await user.click(drawer.getByRole("button", { name: "DuckDuckGo" }));

  expect(drawer.getByRole("button", { name: "DuckDuckGo" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "false");
  expect(drawer.queryByRole("textbox", address)).not.toBeInTheDocument();
  await save();
  expect(api.settingsUpdates).toEqual([{ searchEngine: "https://duckduckgo.com/?q=" }]);
});

test("choosing Custom reveals the address field and its validation error", async () => {
  const { api, user, drawer, save } = await openSettings();
  expect(drawer.queryByRole("textbox", address)).not.toBeInTheDocument();

  await user.click(drawer.getByRole("button", { name: "Custom" }));

  expect(drawer.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("button", { name: "Google" })).toHaveAttribute("aria-pressed", "false");
  await user.clear(drawer.getByRole("textbox", address));
  await user.type(drawer.getByRole("textbox", address), "nope");
  expect(drawer.getByText("Enter a valid http or https address.")).toBeVisible();
  expect(drawer.getByRole("button", { name: "Save" })).toBeDisabled();

  await user.clear(drawer.getByRole("textbox", address));
  await user.type(drawer.getByRole("textbox", address), "https://example.com/?q=");
  await save();
  expect(api.settingsUpdates).toEqual([{ searchEngine: "https://example.com/?q=" }]);
});

test("a saved custom Search engine opens with Custom selected and the address shown", async () => {
  const { drawer } = await openSettings({ settings: { searchEngine: "https://example.com/?q=" } });

  expect(drawer.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("textbox", address)).toHaveValue("https://example.com/?q=");
});

test("Discard returns to the saved preset Search engine", async () => {
  const { user, drawer } = await openSettings();

  await user.click(drawer.getByRole("button", { name: "Custom" }));
  await user.type(drawer.getByRole("textbox", address), "x");
  await user.click(drawer.getByRole("button", { name: "Discard" }));

  expect(drawer.getByRole("button", { name: "Google" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.queryByRole("textbox", address)).not.toBeInTheDocument();
});

test("Custom stays selected across Settings sections while the address still matches a preset", async () => {
  const { user, drawer, openSection } = await openSettings();

  await user.click(drawer.getByRole("button", { name: "Custom" }));
  await openSection("Greeting");
  await openSection("Search");

  expect(drawer.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("textbox", address)).toBeVisible();
});
