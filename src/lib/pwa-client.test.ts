import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isWebPushSupported, urlBase64ToUint8Array } from "./pwa-client";

describe("PWA & Web Push Client Helpers", () => {
  const origWindow = globalThis.window;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "window", {
      value: origWindow,
      configurable: true,
      writable: true,
    });
  });

  it("converts URL-safe Base64 VAPID key to Uint8Array", () => {
    const fakeWindow = {
      atob: (s: string) => Buffer.from(s, "base64").toString("binary"),
    };
    Object.defineProperty(globalThis, "window", {
      value: fakeWindow,
      configurable: true,
      writable: true,
    });

    const bytes = urlBase64ToUint8Array("SGVsbG8"); // "Hello"
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(bytes)).toEqual([72, 101, 108, 108, 111]);
  });

  it("detects Web Push browser support safely in SSR/node environment", () => {
    expect(isWebPushSupported()).toBe(false);
  });
});
