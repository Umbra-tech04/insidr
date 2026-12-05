import { describe, expect, it } from "vitest";
import { photoExtension } from "./photoFile";

const bytes = (...parts: (number[] | string)[]) =>
  Uint8Array.from(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

describe("photoExtension", () => {
  it("accepts JPEG, PNG and WebP when the bytes match the type", () => {
    expect(photoExtension(bytes([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg")).toBe("jpg");
    expect(photoExtension(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]), "image/png")).toBe("png");
    expect(photoExtension(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 "), "image/webp")).toBe("webp");
  });

  it("refuses a type the bytes do not back up", () => {
    expect(photoExtension(bytes("<svg xmlns"), "image/png")).toBeNull();
    expect(photoExtension(bytes([0xff, 0xd8, 0xff]), "image/png")).toBeNull();
    expect(photoExtension(bytes("%PDF-1.7"), "application/pdf")).toBeNull();
    expect(photoExtension(bytes("GIF89a"), "image/gif")).toBeNull();
    expect(photoExtension(new Uint8Array(), "image/jpeg")).toBeNull();
  });
});
