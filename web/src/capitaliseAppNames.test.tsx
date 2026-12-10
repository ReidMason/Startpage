import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { Group } from "@/api";
import { openSettings, renderApp } from "@/test/renderApp";

const app = (id: number, name: string) => ({ id, name, url: `https://example.com/${id}`, iconName: "", iconSvg: "" });

const groups: Group[] = [
  { id: 1, name: "", style: "tiles", collapsed: false, apps: [app(1, "home assistant"), app(2, "iCloud")] },
  { id: 2, name: "media servers", style: "compact", collapsed: false, apps: [app(3, "plex server")] },
];

test("App names are shown as typed by default", async () => {
  renderApp({ groups });

  expect(await screen.findByText("home assistant")).not.toHaveStyle({ textTransform: "capitalize" });
});

test("with it on, App names in every Group style are capitalised but Group names and the greeting are not", async () => {
  renderApp({ groups, settings: { capitaliseAppNames: true } });

  expect(await screen.findByText("home assistant")).toHaveStyle({ textTransform: "capitalize" });
  expect(screen.getByText("plex server")).toHaveStyle({ textTransform: "capitalize" });
  expect(screen.getByText("media servers")).not.toHaveStyle({ textTransform: "capitalize" });
  expect(screen.getByText(/^Good (Morning|Afternoon|Evening)/)).not.toHaveStyle({ textTransform: "capitalize" });
});

test("Filter mode results are capitalised and still match case-insensitively", async () => {
  const { user } = renderApp({ groups, settings: { capitaliseAppNames: true } });
  await screen.findByText("home assistant");

  await user.type(screen.getByRole("textbox", { name: "Search" }), "/HOME");

  expect(await screen.findByText("home assistant")).toHaveStyle({ textTransform: "capitalize" });
});

test("the toggle in the Theme section saves the Setting and applies immediately", async () => {
  const { api, user, drawer, openSection, save } = await openSettings({ groups });
  await openSection("Theme");
  const toggle = drawer.getByRole("switch", { name: "Capitalise app names" });
  expect(toggle).not.toBeChecked();

  await user.click(toggle);

  expect(toggle).toBeChecked();
  expect(screen.getByText("home assistant")).toHaveStyle({ textTransform: "capitalize" });
  expect(drawer.getByRole("button", { name: "Theme" })).toHaveAccessibleDescription("Unsaved changes");
  await save();
  expect(api.settingsUpdates).toEqual([{ capitaliseAppNames: true }]);
});

test("the editor shows the stored name as typed and turning it off restores the display", async () => {
  const { user, drawer, openSection } = await openSettings({ groups, settings: { capitaliseAppNames: true } });

  await user.click(screen.getByRole("button", { name: /home assistant/ }));
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("home assistant");
  await user.click(screen.getByRole("button", { name: "Cancel" }));

  await openSection("Theme");
  await user.click(drawer.getByRole("switch", { name: "Capitalise app names" }));
  expect(screen.getByText("home assistant")).not.toHaveStyle({ textTransform: "capitalize" });
});

test("App names stay capitalised while editing", async () => {
  const { user } = renderApp({ groups, settings: { capitaliseAppNames: true } });
  await screen.findByText("home assistant");

  await user.click(screen.getByRole("button", { name: "Edit" }));

  expect(screen.getByText("home assistant")).toHaveStyle({ textTransform: "capitalize" });
  expect(screen.getByText("plex server")).toHaveStyle({ textTransform: "capitalize" });
});

test("the undo toast shows the deleted App name capitalised", async () => {
  const { api, user } = renderApp({ groups, settings: { capitaliseAppNames: true } });
  api.on("DELETE /api/apps/{id}", () => new Response(null, { status: 204 }));
  await screen.findByText("home assistant");
  await user.click(screen.getByRole("button", { name: "Edit" }));

  await user.click(screen.getByText("home assistant"));
  await user.click(screen.getByRole("button", { name: "Delete" }));

  expect(await screen.findByText("home assistant", { selector: "[role=status] span" })).toHaveStyle({ textTransform: "capitalize" });
});
