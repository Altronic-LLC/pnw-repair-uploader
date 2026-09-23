import { afterEach, describe, expect, it, vi } from "vitest";
import { isTouchDevice } from "./device";

/** Stub the two signals isTouchDevice reads: pointer type and touch points. */
function mockDevice({ coarse, touchPoints }: { coarse: boolean; touchPoints: number }) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("coarse") ? coarse : !coarse,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  Object.defineProperty(navigator, "maxTouchPoints", {
    value: touchPoints,
    configurable: true,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("isTouchDevice", () => {
  it("is true on a phone or tablet (coarse pointer + touch)", () => {
    mockDevice({ coarse: true, touchPoints: 5 });
    expect(isTouchDevice()).toBe(true);
  });

  it("is false on the kiosk desktop (fine pointer, no touch)", () => {
    mockDevice({ coarse: false, touchPoints: 0 });
    expect(isTouchDevice()).toBe(false);
  });

  it("is false on a touchscreen laptop, which also reports a fine pointer", () => {
    mockDevice({ coarse: false, touchPoints: 10 });
    expect(isTouchDevice()).toBe(false);
  });

  it("is false when the pointer is coarse but no touch is reported", () => {
    mockDevice({ coarse: true, touchPoints: 0 });
    expect(isTouchDevice()).toBe(false);
  });
});
