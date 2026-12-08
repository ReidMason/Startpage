import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";

test("Background blur is disabled while the Background image is hidden", async () => {
  const { user, drawer, openSection } = await openSettings({
    settings: { backgroundImageId: 7, backgroundEnabled: true, backgroundBlur: 20 },
    backgroundImageIds: [7],
  });

  await openSection("Background");
  const blur = drawer.getByRole("slider", { name: /Background blur/ });
  expect(blur).toBeEnabled();

  await user.click(drawer.getByRole("switch", { name: "Show background image" }));
  expect(blur).toBeDisabled();
  expect(blur).toHaveValue("20");

  await user.click(drawer.getByRole("switch", { name: "Show background image" }));
  expect(blur).toBeEnabled();
});

test("Detailed weather is disabled while weather is off", async () => {
  const { user, drawer, openSection } = await openSettings({ settings: { detailedWeather: true } });

  await openSection("Greeting");
  const detailed = drawer.getByRole("switch", { name: "Detailed weather" });
  expect(detailed).toBeDisabled();
  expect(detailed).toBeChecked();

  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  expect(detailed).toBeEnabled();
  await user.click(detailed);
  expect(detailed).not.toBeChecked();
});

test("switches toggle by label click, Space and Enter", async () => {
  const { api, user, drawer, openSection } = await openSettings();

  await openSection("Greeting");
  const name = drawer.getByRole("switch", { name: "Show name in greeting" });
  await user.click(drawer.getByText("Show name in greeting"));
  expect(name).toBeChecked();

  name.focus();
  await user.keyboard(" ");
  expect(name).not.toBeChecked();
  await user.keyboard("{Enter}");
  expect(name).toBeChecked();

  await user.click(drawer.getByRole("button", { name: "Save" }));
  await drawer.findByRole("button", { name: "Close" });
  expect(api.settingsUpdates).toEqual([{ showNameInGreeting: true }]);
});
