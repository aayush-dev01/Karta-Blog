import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { head, put } from "@vercel/blob";

const LOCAL_STORAGE_DIR = path.join(process.cwd(), ".local-storage");
const PUBLIC_UPLOADS_DIR = path.join(process.cwd(), "public", "uploads", "admin");
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const allowedImageTypes = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);

type ValidatedImage = {
  buffer: Buffer;
  contentType: string;
  extension: string;
};

export class StorageValidationError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "StorageValidationError";
  }
}

function blobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function resolveLocalPath(relativePath: string) {
  return path.join(LOCAL_STORAGE_DIR, relativePath);
}

async function ensureParentDirectory(filePath: string) {
  await mkdir(path.dirname(filePath), { recursive: true });
}

function isMissingBlobError(error: unknown) {
  return (
    error instanceof Error &&
    /not found|does not exist|404/i.test(error.message)
  );
}

export async function readStoredJson<T>(
  blobPath: string,
  localPath: string,
  fallback: T
): Promise<T> {
  if (blobEnabled()) {
    try {
      const blob = await head(blobPath);
      const response = await fetch(blob.url, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Unable to read blob ${blobPath}`);
      }
      return (await response.json()) as T;
    } catch (error) {
      if (!isMissingBlobError(error)) {
        throw error;
      }
    }
  }

  try {
    const contents = await readFile(resolveLocalPath(localPath), "utf8");
    return JSON.parse(contents) as T;
  } catch {
    return fallback;
  }
}

export async function writeStoredJson(
  blobPath: string,
  localPath: string,
  value: unknown
) {
  const contents = JSON.stringify(value, null, 2);

  if (blobEnabled()) {
    await put(blobPath, contents, {
      access: "public",
      allowOverwrite: true,
      contentType: "application/json",
    });
    return;
  }

  const targetPath = resolveLocalPath(localPath);
  await ensureParentDirectory(targetPath);
  await writeFile(targetPath, contents, "utf8");
}

function sanitizeFilename(filename: string) {
  return filename
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function detectImageType(buffer: Uint8Array) {
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  if (isPng) {
    return "image/png";
  }

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  if (isJpeg) {
    return "image/jpeg";
  }

  const isGif =
    buffer.length >= 6 &&
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61;

  if (isGif) {
    return "image/gif";
  }

  const isWebp =
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50;

  if (isWebp) {
    return "image/webp";
  }

  return null;
}

async function validateUploadedImage(file: File): Promise<ValidatedImage> {
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new StorageValidationError(
      "Upload an image smaller than 5 MB.",
      413
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedType = detectImageType(buffer);

  if (!detectedType) {
    throw new StorageValidationError(
      "Upload a valid JPG, PNG, WEBP, or GIF image.",
      400
    );
  }

  const extension = allowedImageTypes.get(detectedType);
  if (!extension) {
    throw new StorageValidationError(
      "Upload a valid JPG, PNG, WEBP, or GIF image.",
      400
    );
  }

  return {
    buffer,
    contentType: detectedType,
    extension,
  };
}

export async function saveUploadedImage(file: File) {
  const { buffer, contentType, extension } = await validateUploadedImage(file);
  const originalName = sanitizeFilename(file.name || "image");
  const baseName = path.basename(originalName, extension) || "image";
  const uniqueName = `${Date.now()}-${baseName}${extension}`;

  if (blobEnabled()) {
    const blob = await put(`blog-images/${uniqueName}`, buffer, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType,
    });
    return blob.url;
  }

  await mkdir(PUBLIC_UPLOADS_DIR, { recursive: true });
  const localPath = path.join(PUBLIC_UPLOADS_DIR, uniqueName);
  await writeFile(localPath, buffer);
  return `/uploads/admin/${uniqueName}`;
}
