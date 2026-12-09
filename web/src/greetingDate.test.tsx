import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { openSettings, renderApp } from "@/test/renderApp";

const dateName = /\b\d{4}$/;

test("the date links to the Calendar link in the same tab", async () => {
  renderApp({ settings: { calendarLink: "https://calendar.proton.me" } });

  const link = await screen.findByRole("link", { name: dateName });
  expect(link).toHaveAttribute("href", "https://calendar.proton.me");
  expect(link).not.toHaveAttribute("target");
});

test("with None the date is plain text", async () => {
  renderApp();

  expect(await screen.findByText(dateName)).toBeVisible();
  expect(screen.queryByRole("link", { name: dateName })).not.toBeInTheDocument();
});

test("in edit mode the date is not a link", async () => {
  await openSettings({ settings: { calendarLink: "https://calendar.proton.me" } });

  expect(screen.getByText(dateName)).toBeVisible();
  expect(screen.queryByRole("link", { name: dateName })).not.toBeInTheDocument();
});
