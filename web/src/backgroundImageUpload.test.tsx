import { fireEvent, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { openSettings } from "@/test/renderApp";
import type { FakeApiOptions } from "@/test/fakeApi";

const png = (name = "hill.png") => new File(["x"], name, { type: "image/png" });

async function openBackground(options?: FakeApiOptions) {
  const app = await openSettings(options);
  await app.openSection("Background");
  return app;
}

const currentImage = (drawer: Awaited<ReturnType<typeof openBackground>>["drawer"]) =>
  drawer.queryByRole("img", { name: "Current Background image" });

test("clicking the upload area uploads an image that becomes the preview", async () => {
  const { user, drawer } = await openBackground();
  expect(currentImage(drawer)).not.toBeInTheDocument();
  expect(drawer.queryByRole("switch", { name: "Show background image" })).not.toBeInTheDocument();

  await user.upload(drawer.getByLabelText("Background image"), png());
  expect(drawer.queryByText("Drop an image or click to upload")).not.toBeInTheDocument();
  expect(await drawer.findByRole("img", { name: "Current Background image" })).toHaveAttribute("src", "/api/background-images/1");
  expect(drawer.getByRole("switch", { name: "Show background image" })).toBeChecked();
});

test("with no current image the upload area invites a drop or a click", async () => {
  const { drawer } = await openBackground();

  expect(drawer.getByText("Drop an image or click to upload")).toBeVisible();
});

test("dropping files on the upload area uploads only the first", async () => {
  const { api, drawer } = await openBackground();

  fireEvent.drop(drawer.getByText("Drop an image or click to upload"), {
    dataTransfer: { files: [png("hill.png"), png("lake.png")] },
  });

  expect(await drawer.findByRole("img", { name: "Current Background image" })).toHaveAttribute("src", "/api/background-images/1");
  expect(api.startpage.backgroundImages).toEqual([{ id: 1 }]);
});

test("dropping on the preview replaces the current image", async () => {
  const { drawer } = await openBackground({ settings: { backgroundImageId: 7 }, backgroundImageIds: [7] });

  fireEvent.drop(drawer.getByRole("img", { name: "Current Background image" }), { dataTransfer: { files: [png()] } });

  await waitFor(() => expect(currentImage(drawer)).toHaveAttribute("src", "/api/background-images/8"));
});

test("a dropped file is validated like a picked one", async () => {
  const { api, drawer } = await openBackground();

  fireEvent.drop(drawer.getByText("Drop an image or click to upload"), {
    dataTransfer: { files: [new File(["x"], "hill.gif", { type: "image/gif" })] },
  });

  expect(await drawer.findByRole("alert")).toHaveTextContent("Choose a JPEG, PNG or WebP image.");
  expect(api.startpage.backgroundImages).toEqual([]);
});

test("upload and drop are disabled while an upload is in progress", async () => {
  const { api, user, drawer } = await openBackground();
  let uploads = 0;
  api.on("POST /api/background-images", () => {
    uploads += 1;
    return new Promise<Response>(() => {});
  });

  await user.upload(drawer.getByLabelText("Background image"), png());
  expect(await drawer.findByRole("status")).toHaveTextContent("Uploading...");
  expect(drawer.getByLabelText("Background image")).toBeDisabled();

  fireEvent.drop(drawer.getByText("Drop an image or click to upload"), { dataTransfer: { files: [png()] } });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(uploads).toBe(1);
});
