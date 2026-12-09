import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

const address = { name: "Calendar link address" };

const openGreeting = async (options?: Parameters<typeof openSettings>[0]) => {
  const app = await openSettings(options);
  await app.openSection("Greeting");
  return app;
};

test("the Calendar link defaults to None", async () => {
  const { drawer } = await openGreeting();

  expect(drawer.getByRole("button", { name: "None" })).toHaveAttribute("aria-pressed", "true");
  for (const name of ["Google", "Outlook", "iCloud", "Proton", "Custom"]) {
    expect(drawer.getByRole("button", { name })).toHaveAttribute("aria-pressed", "false");
  }
  expect(drawer.queryByRole("textbox", address)).not.toBeInTheDocument();
});

test.each([
  ["Google", "https://calendar.google.com"],
  ["Outlook", "https://outlook.live.com/calendar"],
  ["iCloud", "https://www.icloud.com/calendar"],
  ["Proton", "https://calendar.proton.me"],
])("choosing %s saves its address", async (name, url) => {
  const { api, user, drawer, save } = await openGreeting();

  await user.click(drawer.getByRole("button", { name }));

  expect(drawer.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("button", { name: "None" })).toHaveAttribute("aria-pressed", "false");
  await save();
  expect(api.settingsUpdates).toEqual([{ calendarLink: url }]);
});

test("choosing None clears a saved Calendar link", async () => {
  const { api, user, drawer, save } = await openGreeting({ settings: { calendarLink: "https://calendar.proton.me" } });
  expect(drawer.getByRole("button", { name: "Proton" })).toHaveAttribute("aria-pressed", "true");

  await user.click(drawer.getByRole("button", { name: "None" }));
  await save();

  expect(api.settingsUpdates).toEqual([{ calendarLink: "" }]);
});

test("Custom reveals an address field that must be an http or https address", async () => {
  const { api, user, drawer, save } = await openGreeting();

  await user.click(drawer.getByRole("button", { name: "Custom" }));
  expect(drawer.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("button", { name: "None" })).toHaveAttribute("aria-pressed", "false");

  await user.type(drawer.getByRole("textbox", address), "nope");
  expect(drawer.getAllByText("Enter a valid http or https address.")).not.toHaveLength(0);
  expect(drawer.getByRole("button", { name: "Save" })).toBeDisabled();

  await user.clear(drawer.getByRole("textbox", address));
  await user.type(drawer.getByRole("textbox", address), "https://cal.example.com");
  await save();
  expect(api.settingsUpdates).toEqual([{ calendarLink: "https://cal.example.com" }]);
});

test("a saved Custom address reopens with Custom selected and the address shown", async () => {
  const { drawer } = await openGreeting({ settings: { calendarLink: "https://cal.example.com" } });

  expect(drawer.getByRole("button", { name: "Custom" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.getByRole("textbox", address)).toHaveValue("https://cal.example.com");
});

test("Discard reverts the Calendar link, dropping Custom", async () => {
  const { user, drawer } = await openGreeting();

  await user.click(drawer.getByRole("button", { name: "Custom" }));
  await user.type(drawer.getByRole("textbox", address), "https://cal.example.com");
  await user.click(drawer.getByRole("button", { name: "Discard" }));

  expect(drawer.getByRole("button", { name: "None" })).toHaveAttribute("aria-pressed", "true");
  expect(drawer.queryByRole("textbox", address)).not.toBeInTheDocument();
});
