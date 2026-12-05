import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Type } from "@google/genai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_GEMINI_MODEL, verifyDocument } from "./verifyDocument";

const { construct, generateContent } = vi.hoisted(() => ({
  construct: vi.fn(),
  generateContent: vi.fn(),
}));
vi.mock("@google/genai", async (importOriginal) => ({
  ...await importOriginal<typeof import("@google/genai")>(),
  GoogleGenAI: class {
    models = { generateContent };
    constructor(options: unknown) {
      construct(options);
    }
  },
}));

const extracted = { docType: "lease", city: "Beograd", sinceYear: 2020, confidence: 0.9 };
const pdf = Buffer.from("%PDF-1.7");
let tempDir: string;

beforeEach(async () => {
  vi.stubEnv("GEMINI_API_KEY", "mock-key");
  vi.stubEnv("GEMINI_MODEL", undefined);
  construct.mockReset();
  generateContent.mockReset();
  await mkdir(path.resolve("tmp"), { recursive: true });
  tempDir = await mkdtemp(path.resolve("tmp", "verify-document-"));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(tempDir, { recursive: true, force: true });
});

async function writeDocument(name = "proof.pdf", bytes = pdf) {
  const filePath = path.join(tempDir, name);
  await writeFile(filePath, bytes);
  return filePath;
}

describe("verifyDocument", () => {
  it.each([undefined, ""])("does not start the SDK when the key is %s", async (key) => {
    vi.stubEnv("GEMINI_API_KEY", key);
    const filePath = await writeDocument();

    await expect(verifyDocument(filePath, "Novi Sad")).resolves.toBeNull();
    expect(construct).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
  });

  it.each([
    { name: "proof.pdf", bytes: pdf, mimeType: "application/pdf" },
    { name: "proof.jpg", bytes: Buffer.from([0xff, 0xd8, 0xff]), mimeType: "image/jpeg" },
    {
      name: "proof.png",
      bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      mimeType: "image/png",
    },
  ])("sends $mimeType inline to the configured model with the extraction schema", async ({ name, bytes, mimeType }) => {
    vi.stubEnv("GEMINI_MODEL", "configured-model");
    generateContent.mockResolvedValueOnce({ get text() { return JSON.stringify(extracted); } });
    const filePath = await writeDocument(name, bytes);

    await expect(verifyDocument(filePath, "Novi Sad")).resolves.toEqual(extracted);
    expect(construct).toHaveBeenCalledExactlyOnceWith({ apiKey: "mock-key" });
    expect(generateContent).toHaveBeenCalledExactlyOnceWith({
      model: "configured-model",
      contents: [{
        role: "user",
        parts: [
          { text: expect.stringContaining("Novi Sad") },
          { inlineData: { data: bytes.toString("base64"), mimeType } },
        ],
      }],
      config: {
        httpOptions: { timeout: 20_000 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["docType", "city", "sinceYear", "confidence"],
          properties: {
            docType: { type: Type.STRING, nullable: true },
            city: { type: Type.STRING, nullable: true },
            sinceYear: { type: Type.INTEGER, nullable: true },
            confidence: { type: Type.NUMBER },
          },
        },
      },
    });
  });

  it.each([
    { configured: " \t ", expected: DEFAULT_GEMINI_MODEL },
    { configured: " configured-model ", expected: "configured-model" },
  ])("uses $expected when GEMINI_MODEL is set to '$configured'", async ({ configured, expected }) => {
    vi.stubEnv("GEMINI_MODEL", configured);
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(extracted) });
    const filePath = await writeDocument();

    await expect(verifyDocument(filePath, "Novi Sad")).resolves.toEqual(extracted);
    expect(generateContent).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ model: expected }));
  });

  it.each([{ confidence: 1.5, clamped: 1 }, { confidence: -0.2, clamped: 0 }])(
    "uses the default model and clamps confidence $confidence to $clamped",
    async ({ confidence, clamped }) => {
      const unknown = { docType: null, city: null, sinceYear: null, confidence };
      generateContent.mockResolvedValueOnce({ text: JSON.stringify(unknown) });
      const filePath = await writeDocument();

      await expect(verifyDocument(filePath, "Novi Sad")).resolves.toEqual({ ...unknown, confidence: clamped });
      expect(DEFAULT_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");
      expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({ model: DEFAULT_GEMINI_MODEL }));
    },
  );

  it.each([
    undefined,
    "not JSON",
    "null",
    "[]",
    JSON.stringify({ ...extracted, docType: undefined }),
    JSON.stringify({ ...extracted, city: 4 }),
    JSON.stringify({ ...extracted, sinceYear: 2020.5 }),
    JSON.stringify({ ...extracted, confidence: "0.9" }),
    '{"docType":null,"city":null,"sinceYear":null,"confidence":1e999}',
  ])("returns null for an invalid response: %s", async (text) => {
    generateContent.mockResolvedValueOnce({ text });
    const filePath = await writeDocument();

    await expect(verifyDocument(filePath, "Novi Sad")).resolves.toBeNull();
  });

  it("returns null and logs the reason if Gemini throws", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    generateContent.mockRejectedValueOnce(new Error("SDK unavailable"));
    const filePath = await writeDocument();

    await expect(verifyDocument(filePath, "Novi Sad")).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith("Gemini document verification failed:", "SDK unavailable");
    log.mockRestore();
  });

  it("returns null for a missing file without calling Gemini", async () => {
    await expect(verifyDocument(path.join(tempDir, "missing.pdf"), "Novi Sad")).resolves.toBeNull();
    expect(generateContent).not.toHaveBeenCalled();
  });
});
