import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { StorageMode } from "./types.ts";

export type DataCollection =
  | "creators.json"
  | "promo-codes.json"
  | "subscriptions.json";

function getBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return process.env.BLOB_READ_WRITE_TOKEN.trim();
  }
  for (const [key, val] of Object.entries(process.env)) {
    if (
      key.endsWith("_READ_WRITE_TOKEN") &&
      val &&
      val.trim().startsWith("vercel_blob_rw_")
    ) {
      return val.trim();
    }
  }
  return undefined;
}

export function getStorageMode(): StorageMode {
  if (getBlobToken()) return "vercel-blob";
  if (process.env.VERCEL) return "vercel-unconfigured";
  return "local-json";
}

function getLocalDataDir(): string {
  if (process.env.FITLIFE_DATA_DIR) {
    return process.env.FITLIFE_DATA_DIR;
  }
  return path.join(process.cwd(), "data");
}

function getBlobPrefix(): string {
  const seed =
    process.env.AUTH_SECRET || getBlobToken() || "fitlife-default";
  const hash = createHash("sha256").update(seed).digest("hex").slice(0, 16);
  return `fitlife-data-${hash}`;
}

function collectionBlobPrefix(filename: DataCollection): string {
  const base = filename.replace(/\.json$/, "");
  return `${getBlobPrefix()}/${base}`;
}

async function readLocalJson<T>(
  filename: DataCollection,
  fallback: T,
): Promise<T> {
  const dir = getLocalDataDir();
  const filePath = path.join(dir, filename);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return fallback;
    }
    throw err;
  }
}

async function writeLocalJson<T>(
  filename: DataCollection,
  data: T,
): Promise<void> {
  const dir = getLocalDataDir();
  await fs.mkdir(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  const tmpPath = `${filePath}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, filePath);
}

async function readBlobJson<T>(
  filename: DataCollection,
  fallback: T,
): Promise<T> {
  const token = getBlobToken();
  const { list } = await import("@vercel/blob");
  const prefix = collectionBlobPrefix(filename);
  const result = await list({ prefix, limit: 25, token });
  if (result.blobs.length === 0) return fallback;

  // Pick the newest version by uploadedAt for instant read-after-write consistency
  const latest = [...result.blobs].sort(
    (a, b) =>
      new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
  )[0];

  const res = await fetch(latest.url, { cache: "no-store" });
  if (!res.ok) {
    if (res.status === 404) return fallback;
    throw new Error(
      `Failed to read ${filename} from Vercel Blob (${res.status})`,
    );
  }
  return (await res.json()) as T;
}

async function writeBlobJson<T>(
  filename: DataCollection,
  data: T,
): Promise<void> {
  const token = getBlobToken();
  const { del, list, put } = await import("@vercel/blob");
  const prefix = collectionBlobPrefix(filename);
  const previous = await list({ prefix, limit: 50, token });

  // Write with a unique random suffix so Vercel CDN never serves a stale JSON cache
  const uploaded = await put(
    `${prefix}.json`,
    JSON.stringify(data, null, 2),
    {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json; charset=utf-8",
      cacheControlMaxAge: 60,
      token,
    },
  );

  // Clean up previous snapshots in the background
  const staleUrls = previous.blobs
    .map((b) => b.url)
    .filter((u) => u !== uploaded.url);
  if (staleUrls.length > 0) {
    await del(staleUrls, { token }).catch(() => {});
  }
}

export async function readJsonCollection<T>(
  filename: DataCollection,
  fallback: T,
): Promise<T> {
  const mode = getStorageMode();
  if (mode === "vercel-blob") {
    return readBlobJson(filename, fallback);
  }
  if (mode === "vercel-unconfigured") {
    return fallback;
  }
  return readLocalJson(filename, fallback);
}

export async function writeJsonCollection<T>(
  filename: DataCollection,
  data: T,
): Promise<void> {
  const mode = getStorageMode();
  if (mode === "vercel-blob") {
    return writeBlobJson(filename, data);
  }
  if (mode === "vercel-unconfigured") {
    throw new Error(
      "لم يتم ربط تخزين Vercel Blob بعد! افتح مشروعك على Vercel ← تبويب Storage ← Create Database ← اختر Blob ← اربطه بالمشروع ثم اعمل Redeploy.",
    );
  }
  return writeLocalJson(filename, data);
}
