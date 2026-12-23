import { waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import indexHtml from "../index.html?raw";
import { themeCacheKey } from "@/lib/themeCacheKey";
import { renderApp } from "@/test/renderApp";

const root = document.documentElement;

function reloadBeforeAppStarts() {
  root.removeAttribute("style");
  root.removeAttribute("class");
  const script = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)![1].replaceAll("%THEME_CACHE_KEY%", themeCacheKey);
  window.eval(script);
}

test("reloading with a dark Theme is dark before the app starts", async () => {
  const { api } = renderApp({ settings: { themeId: 2 } });
  await waitFor(() => expect(localStorage.getItem(themeCacheKey)).not.toBeNull());

  reloadBeforeAppStarts();

  expect(root).toHaveClass("dark");
  expect(root.style.getPropertyValue("--background")).toBe(api.themes[1].background);
});

test("reloading with a light Theme stays light", async () => {
  const { api } = renderApp({ settings: { themeId: 1 } });
  await waitFor(() => expect(localStorage.getItem(themeCacheKey)).not.toBeNull());

  reloadBeforeAppStarts();

  expect(root).not.toHaveClass("dark");
  expect(root.style.getPropertyValue("--background")).toBe(api.themes[0].background);
});

test("a Theme cached before Themes had a mode still loads", () => {
  localStorage.setItem(themeCacheKey, JSON.stringify({ "--background": "#1a1b26" }));

  reloadBeforeAppStarts();

  expect(root.style.getPropertyValue("--background")).toBe("#1a1b26");
});
