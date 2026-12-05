import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, unlink, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { at, createHost, NOW } from "@/test/fixtures";
import { BookingError } from "./bookingCore";
import {
  MAX_UPLOAD_BYTES,
  decideVerification,
  listPendingVerifications,
  readVerificationFile,
  shouldAutoApprove,
  submitVerification,
  sweepOrphanUploads,
} from "./verification";

vi.mock("node:fs/promises", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs/promises")>();
  return { ...fs, unlink: vi.fn(fs.unlink) };
});

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock("@google/genai", async (importOriginal) => ({
  ...await importOriginal<typeof import("@google/genai")>(),
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const PNG = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const JPEG = Uint8Array.of(0xff, 0xd8, 0xff);
const PDF = new TextEncoder().encode("%PDF-1.7");
const EXECUTABLE = Uint8Array.of(0x4d, 0x5a, 0x90, 0x00);
const image = () => new File([PNG], "residence.png", { type: "image/png" });

let tempDir: string;
let uploadDir: string;

beforeEach(async () => {
  generateContent.mockReset();
  tempDir = await mkdtemp(path.resolve("tmp", "verification-"));
  uploadDir = path.join(tempDir, "uploads");
  vi.stubEnv("UPLOAD_DIR", uploadDir);
  vi.stubEnv("GEMINI_API_KEY", undefined);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(tempDir, { recursive: true, force: true });
});

async function setup({ member = true } = {}) {
  const host = await createHost({ name: "Milena" });
  const location = await prisma.$transaction(async (tx) => {
    const location = await tx.location.create({
      data: { slug: "novi-sad", name: "Novi Sad", kind: "CITY" },
      select: { id: true, slug: true, name: true },
    });
    if (member) {
      await tx.hostLocation.create({ data: { hostId: host.id, locationId: location.id } });
    }
    return location;
  });
  return { host, location, hostLocationKey: { hostId_locationId: { hostId: host.id, locationId: location.id } } };
}

async function expectBookingError(promise: Promise<unknown>, code: BookingError["code"]) {
  const error = await promise.then(() => null, (error: unknown) => error);
  expect(error).toBeInstanceOf(BookingError);
  expect(error).toHaveProperty("code", code);
}

const verification = (id: string) => prisma.verification.findUniqueOrThrow({ where: { id } });
const uploadPath = (key: string) => path.resolve(uploadDir, key);
const oldMtime = new Date(NOW.getTime() - 11 * 60 * 1000);

async function writeUpload(key: string, mtime: Date) {
  const filePath = uploadPath(key);
  await writeFile(filePath, PNG);
  await utimes(filePath, mtime, mtime);
  return filePath;
}

describe("submitVerification", () => {
  it("rejects a 6 MB PNG because it exceeds the upload limit", async () => {
    const { host, location } = await setup();
    const file = new File([PNG, new Uint8Array(6 * 1024 * 1024 - PNG.byteLength)], "large.png");

    await expect(submitVerification(host.id, location.id, file, NOW)).rejects.toMatchObject({
      code: "INVALID_INPUT",
      message: "File is too large (max " + MAX_UPLOAD_BYTES / (1024 * 1024) + " MB)",
    });
    expect(await prisma.verification.count()).toBe(0);
  });

  it("accepts a PNG at exactly the upload limit", async () => {
    const { host, location } = await setup();
    const file = new File([PNG, new Uint8Array(MAX_UPLOAD_BYTES - PNG.byteLength)], "max.png");

    const { id, status } = await submitVerification(host.id, location.id, file, NOW);

    expect(status).toBe("PENDING");
    expect((await readVerificationFile(id))?.bytes.length).toBe(MAX_UPLOAD_BYTES);
  });

  it.each([
    ["an empty file", () => new File([], "empty.png")],
    ["an executable", () => new File([EXECUTABLE], "program.exe")],
    ["an executable renamed to PNG", () => new File([EXECUTABLE], "program.png", { type: "image/png" })],
    ["a truncated JPEG signature", () => new File([JPEG.subarray(0, 2)], "truncated.jpg", { type: "image/jpeg" })],
  ])("rejects %s", async (_name, file) => {
    const { host, location } = await setup();
    await expectBookingError(submitVerification(host.id, location.id, file(), NOW), "INVALID_INPUT");
    expect(await prisma.verification.count()).toBe(0);
  });

  it.each([
    { bytes: PNG, ext: ".png", contentType: "image/png" },
    { bytes: JPEG, ext: ".jpg", contentType: "image/jpeg" },
    { bytes: PDF, ext: ".pdf", contentType: "application/pdf" },
  ])("uses the signature to store and preview $ext", async ({ bytes, ext, contentType }) => {
    const { host, location } = await setup();
    const file = new File([bytes], "misleading.exe", { type: "application/octet-stream" });
    const { id, status } = await submitVerification(host.id, location.id, file, NOW);
    expect(status).toBe("PENDING");

    const row = await verification(id);
    expect(row).toMatchObject({ hostId: host.id, locationId: location.id, status: "PENDING" });
    expect(row.filePath).toBe(path.basename(row.filePath!));
    expect(row.filePath!.endsWith(ext)).toBe(true);
    expect(path.basename(row.filePath!, ext)).toMatch(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
    expect(await readFile(uploadPath(row.filePath!))).toEqual(Buffer.from(bytes));
    expect(await readVerificationFile(id)).toEqual({ bytes: Buffer.from(bytes), contentType });
  });

  it("rejects a host without the location and removes the upload", async () => {
    const { host, location } = await setup({ member: false });
    await expectBookingError(submitVerification(host.id, location.id, image(), NOW), "FORBIDDEN");
    expect(await prisma.verification.count()).toBe(0);
    expect(await readdir(uploadDir)).toEqual([]);
  });
});

describe("decideVerification", () => {
  it("approves a verification and updates the badge before deleting the file", async () => {
    const { host, location, hostLocationKey } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);

    await expect(decideVerification(id, { approve: true, docType: "lease", sinceYear: 2021 }, "ADMIN"))
      .resolves.toBeUndefined();

    expect(await verification(id)).toMatchObject({
      status: "APPROVED", decidedBy: "ADMIN", filePath: null, docType: "lease", sinceYear: 2021,
    });
    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: 2021, verifiedDocType: "lease",
    });
    await expect(readFile(uploadPath(filePath!))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("uses the stored document type and year when approving", async () => {
    const { host, location, hostLocationKey } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    await prisma.$transaction((tx) => tx.verification.update({
      where: { id }, data: { docType: "bill", sinceYear: 2020 },
    }));

    await decideVerification(id, { approve: true }, "ADMIN");

    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: 2020, verifiedDocType: "bill",
    });
  });

  it("keeps the upload pending when approval has no year", async () => {
    const { host, location, hostLocationKey } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const submitted = await verification(id);

    await expectBookingError(decideVerification(id, { approve: true, docType: "lease" }, "ADMIN"), "INVALID_INPUT");

    expect(await verification(id)).toEqual(submitted);
    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: null, verifiedDocType: null,
    });
    expect(await readFile(uploadPath(submitted.filePath!))).toEqual(Buffer.from(PNG));
  });

  it("rejects a verification, deletes its file, and refuses a second decision", async () => {
    const { host, location, hostLocationKey } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);

    await decideVerification(id, { approve: false, docType: "bill" }, "ADMIN");

    expect(await verification(id)).toMatchObject({
      status: "REJECTED", decidedBy: "ADMIN", filePath: null, docType: "bill",
    });
    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: null, verifiedDocType: null,
    });
    await expect(readFile(uploadPath(filePath!))).rejects.toMatchObject({ code: "ENOENT" });
    await expectBookingError(decideVerification(id, { approve: true, sinceYear: 2021 }, "ADMIN"), "BAD_STATE");
  });

  it("rejects an unknown verification ID", async () => {
    await expectBookingError(decideVerification("unknown", { approve: false }, "ADMIN"), "NOT_FOUND");
  });

  it("keeps the file if a failed badge update rolls back approval", async () => {
    const { host, location, hostLocationKey } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const submitted = await verification(id);
    await prisma.$transaction((tx) => tx.hostLocation.delete({ where: hostLocationKey }));

    await expect(decideVerification(id, { approve: true, sinceYear: 2021 }, "ADMIN")).rejects.toThrow();

    expect(await verification(id)).toEqual(submitted);
    expect(await readFile(uploadPath(submitted.filePath!))).toEqual(Buffer.from(PNG));
  });

  it("can decide a verification whose file is already missing", async () => {
    const { host, location } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);
    await unlink(uploadPath(filePath!));

    await decideVerification(id, { approve: false }, "ADMIN");

    expect(await verification(id)).toMatchObject({ status: "REJECTED", filePath: null });
  });

  it("commits and logs a failed unlink, then recovers the orphan in a later sweep", async () => {
    const { host, location } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);
    const storedPath = uploadPath(filePath!);
    // The sweep after a decision uses real time, so these mtimes are relative to it.
    const realNow = new Date();
    await utimes(storedPath, realNow, realNow);
    const olderOrphan = await writeUpload(randomUUID() + ".png", new Date(realNow.getTime() - 11 * 60 * 1000));

    const unlinkMock = vi.mocked(unlink).mockRejectedValueOnce(Object.assign(new Error("busy"), { code: "EPERM" }));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await expect(decideVerification(id, { approve: false }, "ADMIN")).resolves.toBeUndefined();
      expect(await verification(id)).toMatchObject({ status: "REJECTED", decidedBy: "ADMIN", filePath: null });
      expect(log).toHaveBeenCalledExactlyOnceWith(expect.any(String), expect.objectContaining({
        verificationId: id, filePath,
      }));
      expect(await readFile(storedPath)).toEqual(Buffer.from(PNG));
      await expect(readFile(olderOrphan)).rejects.toMatchObject({ code: "ENOENT" });

      const afterGracePeriod = new Date(realNow.getTime() + 10 * 60 * 1000);
      await expect(sweepOrphanUploads(afterGracePeriod)).resolves.toBe(1);
      await expect(readFile(storedPath)).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      unlinkMock.mockReset();
      log.mockRestore();
    }
  });
});

describe("sweepOrphanUploads", () => {
  it("deletes only old unreferenced uploads with matching names at the root", async () => {
    const { host, location } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);
    const referenced = uploadPath(filePath!);
    await utimes(referenced, oldMtime, oldMtime);
    const legacyReference = await writeUpload(randomUUID() + ".png", oldMtime);
    await prisma.$transaction((tx) => tx.verification.create({
      data: { hostId: host.id, locationId: location.id, filePath: legacyReference },
    }));

    const orphan = await writeUpload(randomUUID() + ".png", oldMtime);
    const fresh = await writeUpload(randomUUID() + ".png", new Date(NOW.getTime() - 60 * 1000));
    const nonmatching = await writeUpload("notes.png", oldMtime);
    const unsupported = await writeUpload(randomUUID() + ".txt", oldMtime);
    const subdirectory = randomUUID() + ".png";
    await mkdir(uploadPath(subdirectory));
    const nested = await writeUpload(path.join(subdirectory, randomUUID() + ".png"), oldMtime);
    await utimes(uploadPath(subdirectory), oldMtime, oldMtime);

    await expect(sweepOrphanUploads(NOW)).resolves.toBe(1);

    await expect(readFile(orphan)).rejects.toMatchObject({ code: "ENOENT" });
    for (const file of [referenced, legacyReference, fresh, nonmatching, unsupported, nested]) {
      expect(await readFile(file)).toEqual(Buffer.from(PNG));
    }
  });

  it("does not see an uncommitted filePath clear from a decision that rolls back", async () => {
    const { host, location } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);
    const stored = uploadPath(filePath!);
    await utimes(stored, oldMtime, oldMtime);

    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const decision = prisma.$transaction(async (tx) => {
      await tx.verification.update({ where: { id }, data: { filePath: null } });
      await gate;
      throw new Error("rollback");
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    const sweep = sweepOrphanUploads(NOW);
    await new Promise((resolve) => setTimeout(resolve, 200));
    release();

    await expect(decision).rejects.toThrow("rollback");
    await expect(sweep).resolves.toBe(0);
    expect(await readFile(stored)).toEqual(Buffer.from(PNG));
    expect(await verification(id)).toMatchObject({ filePath });
  });

  it.runIf(process.platform === "win32")("matches legacy absolute references case-insensitively on Windows", async () => {
    const { host, location } = await setup();
    await mkdir(uploadDir);
    const legacy = await writeUpload(randomUUID() + ".png", oldMtime);
    await prisma.$transaction((tx) => tx.verification.create({
      data: { hostId: host.id, locationId: location.id, filePath: legacy.toUpperCase() },
    }));

    await expect(sweepOrphanUploads(NOW)).resolves.toBe(0);
    expect(await readFile(legacy)).toEqual(Buffer.from(PNG));
  });

  it("returns zero when the upload directory does not exist", async () => {
    await expect(sweepOrphanUploads(NOW)).resolves.toBe(0);
  });

  it("logs a failed unlink and continues deleting other orphans", async () => {
    await mkdir(uploadDir);
    await writeUpload(randomUUID() + ".png", oldMtime);
    await writeUpload(randomUUID() + ".png", oldMtime);
    const unlinkMock = vi.mocked(unlink).mockRejectedValueOnce(Object.assign(new Error("busy"), { code: "EPERM" }));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await expect(sweepOrphanUploads(NOW)).resolves.toBe(1);
      expect(await readdir(uploadDir)).toHaveLength(1);
      expect(log).toHaveBeenCalledOnce();
    } finally {
      unlinkMock.mockReset();
      log.mockRestore();
    }
  });
});

describe("listPendingVerifications", () => {
  it("lists pending rows oldest first with host, location, and preview data", async () => {
    const { host, location } = await setup();
    const newer = await submitVerification(host.id, location.id, image(), NOW);
    const older = await submitVerification(host.id, location.id, image(), NOW);
    const resolved = await submitVerification(host.id, location.id, image(), NOW);
    const first = at("07:00");
    const metadata = { docType: "lease", sinceYear: 2023, aiConfidence: 0.6 };
    const [oldest, latest] = await prisma.$transaction([
      prisma.verification.update({ where: { id: older.id }, data: { createdAt: first, ...metadata } }),
      prisma.verification.update({ where: { id: newer.id }, data: { createdAt: NOW, filePath: null } }),
    ]);
    await decideVerification(resolved.id, { approve: false }, "ADMIN");

    const shared = { hostId: host.id, hostName: host.name, location };
    expect(await listPendingVerifications()).toEqual([
      {
        id: oldest.id, ...shared, ...metadata, createdAt: first.toISOString(),
        filePath: oldest.filePath, fileName: oldest.filePath,
      },
      {
        id: latest.id, ...shared, docType: null, sinceYear: null, aiConfidence: null,
        createdAt: NOW.toISOString(), filePath: null, fileName: null,
      },
    ]);
  });
});

describe("readVerificationFile", () => {
  it("returns null for an unknown ID and for absent or missing files", async () => {
    const { host, location } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);
    await unlink(uploadPath(filePath!));

    expect(await readVerificationFile("unknown")).toBeNull();
    expect(await readVerificationFile(id)).toBeNull();
    await decideVerification(id, { approve: false }, "ADMIN");
    expect(await readVerificationFile(id)).toBeNull();
  });

  it("refuses to preview or delete an absolute path even inside the upload root", async () => {
    const { host, location } = await setup();
    const { id } = await submitVerification(host.id, location.id, image(), NOW);
    const { filePath } = await verification(id);
    const absolutePath = uploadPath(filePath!);
    await prisma.$transaction((tx) => tx.verification.update({
      where: { id }, data: { filePath: absolutePath },
    }));

    expect(await readVerificationFile(id)).toBeNull();
    await decideVerification(id, { approve: false }, "ADMIN");
    expect(await readFile(absolutePath)).toEqual(Buffer.from(PNG));
  });

  it.each(["traversal", "symlink"])("refuses to preview or delete a relative key escaping via %s", async (kind) => {
    const { host, location } = await setup();
    const outsideDir = path.join(tempDir, "outside");
    await mkdir(outsideDir);
    const name = randomUUID() + ".png";
    const outsidePath = path.join(outsideDir, name);
    await writeFile(outsidePath, PNG);
    await mkdir(uploadDir);
    const link = path.join(uploadDir, "linked");
    if (kind === "symlink") await symlink(outsideDir, link, "junction");
    const filePath = kind === "symlink" ? path.join("linked", name) : path.join("..", "outside", name);
    const { id } = await prisma.$transaction((tx) => tx.verification.create({
      data: { hostId: host.id, locationId: location.id, filePath },
    }));

    expect(await readVerificationFile(id)).toBeNull();
    await decideVerification(id, { approve: false }, "ADMIN");
    expect(await readFile(outsidePath)).toEqual(Buffer.from(PNG));
  });
});

const priorYear = NOW.getFullYear() - 1;
const qualifyingResult = { docType: "lease", city: "Novi Sad", sinceYear: priorYear, confidence: 0.8 };

describe("shouldAutoApprove", () => {
  it("matches a trimmed city across case and diacritics at the year and confidence thresholds", () => {
    expect(shouldAutoApprove({ ...qualifyingResult, city: "  BÉoGrAd  " }, "Beograd", NOW)).toBe(true);
  });

  it.each([
    { city: null },
    { city: "" },
    { sinceYear: null },
    { sinceYear: priorYear + 1 },
    { sinceYear: 1949 },
    { sinceYear: 1019 },
    { confidence: 0.79 },
  ])("refuses a result with %j", (change) => {
    expect(shouldAutoApprove({ ...qualifyingResult, ...change }, "Novi Sad", NOW)).toBe(false);
  });
});

describe("Gemini screening on submission", () => {
  it("keeps the submission pending when the key is unset", async () => {
    const { host, location } = await setup();
    const { id, status } = await submitVerification(host.id, location.id, image(), NOW);

    expect(status).toBe("PENDING");
    expect(generateContent).not.toHaveBeenCalled();
    expect(await verification(id)).toMatchObject({
      status: "PENDING", decidedBy: null, docType: null, sinceYear: null, aiConfidence: null,
    });
  });

  it("automatically approves a qualifying result and removes the document", async () => {
    vi.stubEnv("GEMINI_API_KEY", "mock-key");
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(qualifyingResult) });
    const { host, location, hostLocationKey } = await setup();

    const { id, status } = await submitVerification(host.id, location.id, image(), NOW);

    expect(status).toBe("APPROVED");
    expect(await verification(id)).toMatchObject({
      status: "APPROVED", decidedBy: "AI", filePath: null,
      docType: "lease", sinceYear: priorYear, aiConfidence: 0.8,
    });
    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: priorYear, verifiedDocType: "lease",
    });
    expect(await readdir(uploadDir)).toEqual([]);
  });

  it("automatically approves a qualifying result with no document type", async () => {
    vi.stubEnv("GEMINI_API_KEY", "mock-key");
    generateContent.mockResolvedValueOnce({ text: JSON.stringify({ ...qualifyingResult, docType: null }) });
    const { host, location, hostLocationKey } = await setup();

    const { id, status } = await submitVerification(host.id, location.id, image(), NOW);

    expect(status).toBe("APPROVED");
    expect(await verification(id)).toMatchObject({ status: "APPROVED", docType: null, filePath: null });
    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: priorYear, verifiedDocType: null,
    });
  });

  it.each([
    { sinceYear: priorYear + 1 },
    { confidence: 0.79 },
    { city: "Beograd" },
  ])("keeps nonqualifying metadata pending for review when the result has %j", async (change) => {
    const result = { ...qualifyingResult, ...change };
    vi.stubEnv("GEMINI_API_KEY", "mock-key");
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(result) });
    const { host, location, hostLocationKey } = await setup();

    const { id, status } = await submitVerification(host.id, location.id, image(), NOW);

    expect(status).toBe("PENDING");
    const row = await verification(id);
    expect(row).toMatchObject({
      status: "PENDING", decidedBy: null,
      docType: result.docType, sinceYear: result.sinceYear, aiConfidence: result.confidence,
    });
    expect(await readFile(uploadPath(row.filePath!))).toEqual(Buffer.from(PNG));
    expect(await prisma.hostLocation.findUniqueOrThrow({ where: hostLocationKey })).toMatchObject({
      verifiedSince: null, verifiedDocType: null,
    });
  });

  it("keeps the upload pending after an SDK error", async () => {
    vi.stubEnv("GEMINI_API_KEY", "mock-key");
    generateContent.mockRejectedValueOnce(new Error("SDK unavailable"));
    const { host, location } = await setup();

    const { id, status } = await submitVerification(host.id, location.id, image(), NOW);

    expect(generateContent).toHaveBeenCalledOnce();
    expect(status).toBe("PENDING");
    expect(await verification(id)).toMatchObject({ status: "PENDING", aiConfidence: null });
    expect(await readVerificationFile(id)).toEqual({ bytes: Buffer.from(PNG), contentType: "image/png" });
  });

  it("preserves an admin decision made while Gemini is running", async () => {
    vi.stubEnv("GEMINI_API_KEY", "mock-key");
    const { host, location } = await setup();
    generateContent.mockImplementationOnce(async () => {
      const { id } = await prisma.verification.findFirstOrThrow({ where: { hostId: host.id } });
      await decideVerification(id, { approve: false, docType: "admin review" }, "ADMIN");
      return { text: JSON.stringify(qualifyingResult) };
    });

    const { id, status } = await submitVerification(host.id, location.id, image(), NOW);

    expect(status).toBe("PENDING");
    expect(await verification(id)).toMatchObject({
      status: "REJECTED", decidedBy: "ADMIN", filePath: null, docType: "admin review", aiConfidence: null,
    });
  });

  it("returns approval if file cleanup fails after the automatic decision commits", async () => {
    vi.stubEnv("GEMINI_API_KEY", "mock-key");
    const { host, location } = await setup();
    generateContent.mockImplementationOnce(async () => {
      const { filePath } = await prisma.verification.findFirstOrThrow({ where: { hostId: host.id } });
      const storedPath = uploadPath(filePath!);
      await unlink(storedPath);
      await mkdir(storedPath);
      return { text: JSON.stringify(qualifyingResult) };
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { id, status } = await submitVerification(host.id, location.id, image(), NOW);
      expect(status).toBe("APPROVED");
      expect(await verification(id)).toMatchObject({ status: "APPROVED", decidedBy: "AI", filePath: null });
      expect(log).toHaveBeenCalledOnce();
    } finally {
      log.mockRestore();
    }
  });
});
