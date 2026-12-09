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

test("Detailed weather is hidden while weather is off", async () => {
  const { user, drawer, openSection } = await openSettings({ settings: { detailedWeather: true } });

  await openSection("Greeting");
  expect(drawer.queryByRole("switch", { name: "Detailed weather" })).not.toBeInTheDocument();

  await user.click(drawer.getByRole("switch", { name: "Show weather" }));
  const detailed = drawer.getByRole("switch", { name: "Detailed weather" });
  expect(detailed).toBeChecked();
  await user.click(detailed);
  expect(detailed).not.toBeChecked();
});

test("switches toggle by label click, Space and Enter", async () => {
  const { api, user, drawer, openSection, save } = await openSettings();

  await openSection("Greeting");
  const name = drawer.getByRole("switch", { name: "Show name in greeting" });
  await user.click(drawer.getByText("Show name in greeting"));
  expect(name).toBeChecked();

  name.focus();
  await user.keyboard(" ");
  expect(name).not.toBeChecked();
  await user.keyboard("{Enter}");
  expect(name).toBeChecked();

  await save();
  expect(api.settingsUpdates).toEqual([{ showNameInGreeting: true }]);
});
