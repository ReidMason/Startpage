import { expect, test } from "vitest";

import type { FakeApiOptions } from "@/test/fakeApi";
import { openSettings } from "@/test/renderApp";

async function openBackground(options?: FakeApiOptions) {
  const app = await openSettings(options);
  await app.openSection("Background");
  return app;
}

const threeImages: FakeApiOptions = { settings: { backgroundImageId: 7 }, backgroundImageIds: [9, 8, 7] };

test("the other kept images sit behind a collapsed row", async () => {
  const { user, drawer } = await openBackground(threeImages);
  const row = drawer.getByRole("button", { name: "Previous images (2)" });
  expect(row).toHaveAttribute("aria-expanded", "false");
  expect(drawer.queryByRole("button", { name: /Use image/ })).not.toBeInTheDocument();

  await user.click(row);

  expect(row).toHaveAttribute("aria-expanded", "true");
  expect(drawer.getAllByRole("button", { name: /Use image/ })).toHaveLength(2);
});

test("there is no row when the current image is the only one kept", async () => {
  const { drawer } = await openBackground({ settings: { backgroundImageId: 7 }, backgroundImageIds: [7] });

  expect(drawer.queryByRole("button", { name: /Previous images/ })).not.toBeInTheDocument();
});

test("selecting a previous image makes it current and Save sends it", async () => {
  const { api, user, drawer } = await openBackground(threeImages);
  await user.click(drawer.getByRole("button", { name: "Previous images (2)" }));

  await user.click(drawer.getByRole("button", { name: "Use image 1" }));

  expect(drawer.getByRole("img", { name: "Current Background image" })).toHaveAttribute("src", "/api/background-images/9");
  expect(drawer.getByRole("button", { name: "Previous images (2)" })).toBeVisible();
  await user.click(drawer.getByRole("button", { name: "Save" }));
  await drawer.findByRole("button", { name: "Close" });
  expect(api.settingsUpdates).toEqual([{ backgroundImageId: 9, backgroundEnabled: true }]);
});

test("deleting a previous image takes a second confirming click", async () => {
  const { api, user, drawer } = await openBackground(threeImages);
  await user.click(drawer.getByRole("button", { name: "Previous images (2)" }));

  await user.click(drawer.getByRole("button", { name: "Delete image 1" }));
  expect(api.startpage.backgroundImages).toHaveLength(3);

  await user.click(drawer.getByRole("button", { name: "Delete permanently?" }));
  expect(await drawer.findByRole("button", { name: "Previous images (1)" })).toBeVisible();
  expect(api.startpage.backgroundImages).toEqual([{ id: 8 }, { id: 7 }]);
});

test("moving away from a delete button cancels the confirmation", async () => {
  const { api, user, drawer } = await openBackground(threeImages);
  await user.click(drawer.getByRole("button", { name: "Previous images (2)" }));
  await user.click(drawer.getByRole("button", { name: "Delete image 1" }));

  await user.click(drawer.getByRole("heading", { name: "Background" }));

  expect(drawer.queryByRole("button", { name: "Delete permanently?" })).not.toBeInTheDocument();
  await user.click(drawer.getByRole("button", { name: "Delete image 1" }));
  expect(api.startpage.backgroundImages).toHaveLength(3);
});

test("Discard does not restore a deleted current image", async () => {
  const { api, user, drawer } = await openBackground({
    settings: { backgroundImageId: 7, backgroundEnabled: true },
    backgroundImageIds: [8, 7],
  });
  await user.click(drawer.getByRole("switch", { name: "Show background image" }));

  await user.click(drawer.getByRole("button", { name: "Delete current image" }));
  expect(api.startpage.backgroundImages).toHaveLength(2);
  await user.click(drawer.getByRole("button", { name: "Delete permanently?" }));

  expect(await drawer.findByText("Drop an image or click to upload")).toBeVisible();
  expect(api.startpage.backgroundImages).toEqual([{ id: 8 }]);
  await user.click(drawer.getByRole("button", { name: "Discard" }));
  expect(drawer.getByText("Drop an image or click to upload")).toBeVisible();
  expect(drawer.getByRole("button", { name: "Previous images (1)" })).toBeVisible();
});
