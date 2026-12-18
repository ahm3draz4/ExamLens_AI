import { readFile, writeFile, rm } from "node:fs/promises";
import { v2 as cloud } from "cloudinary";
import { fail, local, requireSetting } from "./core";

function configure() {
  cloud.config({
    cloud_name: requireSetting("CLOUDINARY_CLOUD_NAME"),
    api_key: requireSetting("CLOUDINARY_API_KEY"),
    api_secret: requireSetting("CLOUDINARY_API_SECRET"),
    secure: true,
  });
}
const options = {
  resource_type: "raw",
  type: "authenticated",
  timeout: 20000,
} as const;
const key = (id: string) => "examlens/" + id + ".pdf";
// id is a server-generated UUID obtained from an owner-scoped record.
export async function putFile(id: string, file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  if (local)
    return writeFile(".local-data/" + id + ".pdf", bytes, {
      flag: "wx",
      mode: 0o600,
    });
  configure();
  await new Promise<void>((resolve, reject) => {
    const stream = cloud.uploader.upload_stream(
      { ...options, public_id: key(id), overwrite: false },
      (error, result) =>
        error || result?.public_id !== key(id)
          ? reject(new Error("Upload failed"))
          : resolve(),
    );
    stream.once("error", reject);
    stream.end(bytes);
  }).catch(() =>
    fail(503, "Private document storage is unavailable. Try pasting the text."),
  );
}
export async function getFile(id: string) {
  if (local) return readFile(".local-data/" + id + ".pdf");
  configure();
  const url = cloud.utils.private_download_url(key(id), "", {
    ...options,
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });
  const response = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    fail(503, "Document unavailable. Check the storage delivery policy.");
  return Buffer.from(await response.arrayBuffer());
}
export async function deleteFile(id: string) {
  if (local) return rm(".local-data/" + id + ".pdf", { force: true });
  configure();
  const response = await cloud.uploader.destroy(key(id), {
    ...options,
    invalidate: true,
  });
  if (!["ok", "not found"].includes(response.result))
    fail(503, "Unable to delete file. Please retry.");
}

export async function brandingImage(file: File) {
  const b = Buffer.from(await file.arrayBuffer());
  if (
    b.length > 1500000 ||
    !(
      (file.type === "image/png" &&
        b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") ||
      (file.type === "image/jpeg" &&
        b.subarray(0, 3).toString("hex") === "ffd8ff")
    )
  )
    fail(415, "Choose a JPEG or PNG up to 1.5 MB.");
  configure();
  const result = await cloud.uploader.upload(
    "data:" + file.type + ";base64," + b.toString("base64"),
    {
      resource_type: "image",
      folder: "examlens-brand",
      format: "jpg",
      transformation: [{ width: 1400, height: 1200, crop: "limit" }],
    },
  );
  return result.secure_url;
}

export async function health() {
  configure();
  const start = Date.now();
  const [storage, inference] = await Promise.all([
    cloud.api
      .ping()
      .then((r: { status: string }) => r.status === "ok")
      .catch(() => false),
    fetch(new URL("/health", requireSetting("INFERENCE_URL")), {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    })
      .then((r) => r.ok)
      .catch(() => false),
  ]);
  return { database: true, storage, inference, ms: Date.now() - start };
}
