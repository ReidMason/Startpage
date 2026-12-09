import { within } from "@testing-library/react";
import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

test("a Settings section with unsaved changes is marked on the rail", async () => {
  const { user, drawer, openSection } = await openSettings();
  const rail = (name: string) => drawer.getByRole("button", { name });

  expect(rail("Greeting")).not.toHaveAccessibleDescription();
  await openSection("Greeting");
  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  await openSection("Search");

  expect(rail("Greeting")).toHaveAccessibleDescription("Unsaved changes");
  expect(rail("Search")).not.toHaveAccessibleDescription();

  await openSection("Greeting");
  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  expect(rail("Greeting")).not.toHaveAccessibleDescription();
});

test("the footer names the Settings sections with unsaved changes until Discard", async () => {
  const { user, drawer, openSection } = await openSettings({ backgroundImageIds: [7] });

  expect(drawer.queryByText(/Unsaved changes in/)).not.toBeInTheDocument();
  await openSection("Background");
  await user.click(drawer.getByRole("button", { name: "Previous images (1)" }));
  await user.click(drawer.getByRole("button", { name: "Use image 1" }));
  await openSection("Search");
  await user.type(drawer.getByRole("textbox", { name: "Search placeholder" }), " the web");

  expect(drawer.getByText("Unsaved changes in Search, Background")).toBeVisible();
  await user.click(drawer.getByRole("button", { name: "Discard" }));

  expect(drawer.queryByText(/Unsaved changes in/)).not.toBeInTheDocument();
  expect(drawer.getByRole("button", { name: "Search" })).not.toHaveAccessibleDescription();
  expect(drawer.getByRole("button", { name: "Background" })).not.toHaveAccessibleDescription();
});

test("Save clears the unsaved markers", async () => {
  const { user, drawer, openSection, save } = await openSettings();

  await openSection("Greeting");
  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  await save();

  expect(drawer.queryByText(/Unsaved changes in/)).not.toBeInTheDocument();
  expect(drawer.getByRole("button", { name: "Greeting" })).not.toHaveAccessibleDescription();
});

test("an invalid value marks its Settings section and is named above the disabled Save", async () => {
  const { user, drawer, openSection } = await openSettings({ settings: { searchEngine: "https://example.com/?q=" } });
  const search = drawer.getByRole("button", { name: "Search" });
  const address = drawer.getByRole("textbox", { name: "Search engine address" });

  await user.clear(address);
  await openSection("Greeting");

  expect(search).toHaveAccessibleDescription("Invalid value, unsaved changes");
  expect(within(search).getByText("!")).toBeVisible();
  expect(within(search).getByTestId("unsaved-dot")).toBeVisible();
  expect(drawer.getByRole("button", { name: "Save" })).toBeDisabled();
  expect(drawer.getByRole("button", { name: "Save" })).toHaveAccessibleDescription("Invalid Search engine address in Search");
  expect(drawer.getByText("Invalid Search engine address in Search")).toBeVisible();

  await user.click(drawer.getByRole("button", { name: "Discard" }));

  expect(search).not.toHaveAccessibleDescription();
  expect(drawer.queryByText(/Invalid Search engine address/)).not.toBeInTheDocument();
});
