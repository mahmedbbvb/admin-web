import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";

export type DataCollection =
  | "creators.json"
  | "promo-codes.json"
  | "subscriptions.json";

export function getStorageMode(): "vercel-blob" | "local-json" {
  return process.env.BLOB_READ_WRITE_TOKEN ? "vercel-blob" : "local-json";
}

function getLocalDataDir(): string {
  if (process.env.FITLIFE_DATA_DIR) {
    return process.env.FITLIFE_DATA_DIR;
  }
  return path.join(process.cwd(), "data");
}

function getBlobPrefix(): string {
  const seed =
    process.env.AUTH_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    "fitlife-default";
  const hash = createHash("sha256").update(seed).digest("hex").slice(0, 16);
  return `fitlife-data-${hash}`;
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
  const { list } = await import("@vercel/blob");
  const pathname = `${getBlobPrefix()}/${filename}`;
  const result = await list({ prefix: pathname, limit: 5 });
  const match = result.blobs.find((b) => b.pathname === pathname);
  if (!match) return fallback;

  const url = `${match.url}?t=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    if (res.status === 404) return fallback;
    throw new Error(`Failed to read ${filename} from Vercel Blob (${res.status})`);
  }
  return (await res.json()) as T;
}

async function writeBlobJson<T>(
  filename: DataCollection,
  data: T,
): Promise<void> {
  const { put } = await import("@vercel/blob");
  const pathname = `${getBlobPrefix()}/${filename}`;
  await put(pathname, JSON.stringify(data, null, 2), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
    cacheControlMaxAge: 0,
  });
}

export async function readJsonCollection<T>(
  filename: DataCollection,
  fallback: T,
): Promise<T> {
  if (getStorageMode() === "vercel-blob") {
    return readBlobJson(filename, fallback);
  }
  return readLocalJson(filename, fallback);
}

export async function writeJsonCollection<T>(
  filename: DataCollection,
  data: T,
): Promise<void> {
  if (getStorageMode() === "vercel-blob") {
    return writeBlobJson(filename, data);
  }
  return writeLocalJson(filename, data);
}
