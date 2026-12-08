import { describe, expect, it } from "vitest";
import { downscaledSize } from "./backgroundImage";

describe("downscaledSize", () => {
  it("shrinks a wider picture to the maximum width, keeping its shape", () => {
    expect(downscaledSize({ width: 7680, height: 4320 }, 3840)).toEqual({ width: 3840, height: 2160 });
  });

  it("never upscales", () => {
    expect(downscaledSize({ width: 800, height: 600 }, 3840)).toEqual({ width: 800, height: 600 });
  });

  it("rounds to whole pixels and keeps at least one", () => {
    expect(downscaledSize({ width: 4000, height: 3001 }, 3840)).toEqual({ width: 3840, height: 2881 });
    expect(downscaledSize({ width: 10000, height: 1 }, 3840)).toEqual({ width: 3840, height: 1 });
  });
});
