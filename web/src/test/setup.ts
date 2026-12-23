import "@testing-library/jest-dom/vitest";

import { _api } from "@iconify/react";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Iconify captures fetch at import time and would otherwise reach the network
_api.setFetch(() => new Promise<Response>(() => {}));

window.matchMedia = (query) =>
  Object.assign(new EventTarget(), { matches: false, media: query }) as unknown as MediaQueryList;

// jsdom can neither decode nor encode images
globalThis.createImageBitmap = async () => ({ width: 800, height: 600, close() {} });
HTMLCanvasElement.prototype.getContext = (() => ({ drawImage() {} })) as unknown as HTMLCanvasElement["getContext"];
HTMLCanvasElement.prototype.toBlob = (callback, type) => callback(new Blob(["image"], { type }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("class");
});
