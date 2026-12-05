import { randomUUID } from "node:crypto";
import { lstat, mkdir, open, readFile, readdir, realpath, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { verifyDocument, type DocumentVerificationResult } from "@/lib/ai/verifyDocument";
import { prisma } from "@/lib/db";
import { BookingError, TX_OPTIONS } from "./bookingCore";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_DIR = "uploads";
export const AI_MIN_CONFIDENCE = 0.8;
/** The earliest year a badge may show; the admin form and the AI rule share it. */
export const FIRST_VERIFIED_YEAR = 1950;
export const ORPHAN_MIN_AGE_MS = 10 * 60 * 1000;
export const ALLOWED_TYPES = [
  { signature: Buffer.from([0xff, 0xd8, 0xff]), extension: ".jpg", contentType: "image/jpeg" },
  { signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), extension: ".png", contentType: "image/png" },
  { signature: Buffer.from("%PDF-"), extension: ".pdf", contentType: "application/pdf" },
] as const;

const UPLOAD_UUID_PATTERN = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export type PendingVerificationView = {
  id: string;
  hostId: string;
  hostName: string;
  location: { id: string; slug: string; name: string };
  docType: string | null;
  sinceYear: number | null;
  aiConfidence: number | null;
  createdAt: string;
  filePath: string | null;
  fileName: string | null;
};

function uploadRoot(): string {
  return path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || UPLOAD_DIR);
}

function isWithin(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative);
}

function resolveUploadKey(root: string, key: string): string | null {
  // Reject rooted paths, including Windows drive-relative paths.
  if (path.win32.parse(key).root) return null;
  const candidate = path.resolve(root, key);
  return candidate !== root && isWithin(root, candidate) ? candidate : null;
}

function detectType(bytes: Buffer) {
  return ALLOWED_TYPES.find(({ signature }) => bytes.subarray(0, signature.length).equals(signature));
}

function normalizeCity(city: string): string {
  return city.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function shouldAutoApprove(
  result: DocumentVerificationResult,
  expectedCity: string,
  now: Date,
): result is DocumentVerificationResult & { sinceYear: number } {
  const city = normalizeCity(result.city ?? "");
  return city.length > 0
    && city === normalizeCity(expectedCity)
    && result.sinceYear !== null
    && result.sinceYear >= FIRST_VERIFIED_YEAR
    && result.sinceYear <= now.getFullYear() - 1
    && result.confidence >= AI_MIN_CONFIDENCE;
}

async function removeStoredFile(fileKey: string, root: string): Promise<boolean> {
  const candidate = resolveUploadKey(root, fileKey);
  if (!candidate) return false;

  try {
    const canonicalRoot = await realpath(root);
    const parent = await realpath(path.dirname(candidate));
    // Resolve parent links, then unlink the entry itself even if it is a link.
    if (!isWithin(canonicalRoot, parent)) return false;
    await unlink(path.join(parent, path.basename(candidate)));
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return false;
  }
}

export async function sweepOrphanUploads(now: Date = new Date()): Promise<number> {
  const root = uploadRoot();
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }

  const cutoff = now.getTime() - ORPHAN_MIN_AGE_MS;
  const candidates: string[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const extension = path.extname(entry.name);
    if (!UPLOAD_UUID_PATTERN.test(path.basename(entry.name, extension))) continue;
    if (!ALLOWED_TYPES.some((type) => type.extension === extension)) continue;

    try {
      const file = await lstat(path.join(root, entry.name));
      if (file.isFile() && file.mtimeMs <= cutoff) candidates.push(entry.name);
    } catch (error) {
      console.error("Could not inspect a verification upload during orphan cleanup", { filePath: entry.name, error });
    }
  }
  if (candidates.length === 0) return 0;

  // Read through a queued transaction: a plain read on the shared SQLite connection could see another
  // transaction's uncommitted filePath clear and delete a file that its rollback then restores.
  const records = await prisma.$transaction(
    (tx) => tx.verification.findMany({ where: { filePath: { not: null } }, select: { filePath: true } }),
    TX_OPTIONS,
  );
  // Windows paths are case-insensitive, so compare them case-folded there.
  const identity = (p: string) => (process.platform === "win32" ? p.toLowerCase() : p);
  // Protect existing absolute references to files in this root as well as relative keys.
  const referenced = new Set(records.map(({ filePath }) => filePath && identity(path.resolve(root, filePath))));

  let deleted = 0;
  for (const fileKey of candidates) {
    if (referenced.has(identity(path.join(root, fileKey)))) continue;
    try {
      if (await removeStoredFile(fileKey, root)) deleted++;
    } catch (error) {
      console.error("Could not delete an orphaned verification upload", { filePath: fileKey, error });
    }
  }
  return deleted;
}

export async function submitVerification(
  hostId: string,
  locationId: string,
  file: File,
  now: Date = new Date(),
): Promise<{ id: string; status: "PENDING" | "APPROVED" }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    const maxMegabytes = MAX_UPLOAD_BYTES / (1024 * 1024);
    throw new BookingError("INVALID_INPUT", "File is too large (max " + maxMegabytes + " MB)");
  }
  if (file.size === 0) {
    throw new BookingError("INVALID_INPUT", "File is empty");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = detectType(bytes);
  if (!type) throw new BookingError("INVALID_INPUT", "Only JPG, PNG or PDF files are accepted");

  const root = uploadRoot();
  const fileKey = randomUUID() + type.extension;
  const filePath = path.join(root, fileKey);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const fileHandle = await open(filePath, "wx", 0o600);
  let submission;
  try {
    try {
      await fileHandle.writeFile(bytes);
    } finally {
      await fileHandle.close();
    }

    submission = await prisma.$transaction(async (tx) => {
      const membership = await tx.hostLocation.findUnique({
        where: { hostId_locationId: { hostId, locationId } },
        select: { id: true },
      });
      if (!membership) throw new BookingError("FORBIDDEN", "Host does not have this location");

      return tx.verification.create({
        data: { hostId, locationId, filePath: fileKey, status: "PENDING", createdAt: now },
        select: { id: true, location: { select: { name: true } } },
      });
    }, TX_OPTIONS);
  } catch (error) {
    await removeStoredFile(fileKey, root).catch(() => {
      // Preserve the original submission error if removing the upload also fails.
    });
    throw error;
  }

  await sweepQuietly({ after: "submission" });

  const { id, location } = submission;
  try {
    const result = await verifyDocument(filePath, location.name);
    if (!result) return { id, status: "PENDING" };

    const { count } = await prisma.$transaction((tx) => tx.verification.updateMany({
      where: { id, status: "PENDING" },
      data: { docType: result.docType, sinceYear: result.sinceYear, aiConfidence: result.confidence },
    }), TX_OPTIONS);

    if (count === 0 || !shouldAutoApprove(result, location.name, now)) return { id, status: "PENDING" };

    await decideVerification(id, {
      approve: true,
      sinceYear: result.sinceYear,
      ...(result.docType === null ? {} : { docType: result.docType }),
    }, "AI");
    return { id, status: "APPROVED" };
  } catch {
    // The submission is already saved. A concurrent decision may have resolved it.
    return { id, status: "PENDING" };
  }
}

export async function decideVerification(
  id: string,
  d: { approve: boolean; docType?: string; sinceYear?: number },
  by: "AI" | "ADMIN",
): Promise<void> {
  const filePath = await prisma.$transaction(async (tx) => {
    const record = await tx.verification.findUnique({ where: { id } });
    if (!record) throw new BookingError("NOT_FOUND", "Verification not found");
    if (record.status !== "PENDING") {
      throw new BookingError("BAD_STATE", "Verification has already been decided");
    }

    const sinceYear = d.sinceYear ?? record.sinceYear;
    const docType = d.docType ?? record.docType;
    if (d.approve && sinceYear === null) {
      throw new BookingError("INVALID_INPUT", "Approval requires a year");
    }

    await tx.verification.update({
      where: { id },
      data: {
        status: d.approve ? "APPROVED" : "REJECTED",
        decidedBy: by,
        filePath: null,
        docType,
        sinceYear,
      },
    });
    if (d.approve) {
      await tx.hostLocation.update({
        where: { hostId_locationId: { hostId: record.hostId, locationId: record.locationId } },
        data: { verifiedSince: sinceYear, verifiedDocType: docType },
      });
    }
    return record.filePath;
  }, TX_OPTIONS);

  if (filePath) {
    try {
      await removeStoredFile(filePath, uploadRoot());
    } catch (error) {
      console.error("Could not delete the verification file after the decision", { verificationId: id, filePath, error });
    }
  }
  await sweepQuietly({ after: "decision", verificationId: id });
}

/** Best-effort orphan cleanup; it never fails the operation that triggered it. */
async function sweepQuietly(context: Record<string, string>): Promise<void> {
  try {
    // Real time on purpose: a fake "now" must never make fresh, still-uncommitted uploads look old.
    await sweepOrphanUploads();
  } catch (error) {
    console.error("Could not sweep orphaned verification uploads", { ...context, error });
  }
}

export async function listPendingVerifications(): Promise<PendingVerificationView[]> {
  const records = await prisma.verification.findMany({
    where: { status: "PENDING" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      host: { select: { name: true } },
      location: { select: { id: true, slug: true, name: true } },
    },
  });

  return records.map((record) => ({
    id: record.id,
    hostId: record.hostId,
    hostName: record.host.name,
    location: record.location,
    docType: record.docType,
    sinceYear: record.sinceYear,
    aiConfidence: record.aiConfidence,
    createdAt: record.createdAt.toISOString(),
    filePath: record.filePath,
    fileName: record.filePath ? path.basename(record.filePath) : null,
  }));
}

export async function readVerificationFile(id: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  const record = await prisma.verification.findUnique({ where: { id }, select: { filePath: true } });
  if (!record?.filePath) return null;

  const root = uploadRoot();
  const candidate = resolveUploadKey(root, record.filePath);
  if (!candidate) return null;

  try {
    const canonicalRoot = await realpath(root);
    const canonicalFile = await realpath(/* turbopackIgnore: true */ candidate);
    if (!isWithin(canonicalRoot, canonicalFile) || !(await stat(canonicalFile)).isFile()) return null;

    const bytes = await readFile(canonicalFile);
    const type = detectType(bytes);
    return type ? { bytes, contentType: type.contentType } : null;
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === "ENOENT" || code === "ENOTDIR" || code === "ELOOP") return null;
    throw error;
  }
}
