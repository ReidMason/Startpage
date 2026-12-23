import { act, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { openSettings, renderApp } from "@/test/renderApp";

const root = document.documentElement;

afterEach(() => vi.restoreAllMocks());

test("the page is styled as dark only while a dark Theme is shown", async () => {
  const { user, drawer, openSection } = await openSettings({ themeNames: ["light", "dark", "tokyo-night"] });
  await openSection("Theme");
  expect(root).not.toHaveClass("dark");

  await user.click(drawer.getByRole("radio", { name: "Tokyo Night" }));
  expect(root).toHaveClass("dark");

  await user.click(drawer.getByRole("radio", { name: "Light" }));
  expect(root).not.toHaveClass("dark");
});

test("System follows the browser's preference as it changes", async () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
  renderApp();
  await waitFor(() => expect(root).toHaveClass("dark"));

  media.matches = false;
  act(() => void media.dispatchEvent(new Event("change")));

  expect(root).not.toHaveClass("dark");
});
