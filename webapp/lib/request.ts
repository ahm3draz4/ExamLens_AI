import { NextRequest } from "next/server";
import { fail } from "./core";

export function checkOrigin(req: NextRequest) {
  if (req.method === "GET") return;
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  if (
    (site && site !== "same-origin" && site !== "none") ||
    (origin &&
      !(
        origin === "https://" + req.headers.get("host") ||
        (process.env.NODE_ENV !== "production" &&
          origin === "http://" + req.headers.get("host"))
      ))
  ) {
    fail(403, "Please submit this form from ExamLens.");
  }
}

export async function readInput(
  req: NextRequest,
  allowUpload = false,
): Promise<unknown> {
  const type = req.headers.get("content-type") ?? "";
  const multipart = allowUpload && type.startsWith("multipart/form-data;");
  if (!multipart && type.split(";")[0] !== "application/json")
    fail(415, "Unsupported content type.");
  const limit = multipart ? 4100000 : 250000;
  if (Number(req.headers.get("content-length")) > limit)
    fail(413, "The request is too large.");
  const reader = req.body?.getReader();
  if (!reader) fail(400, "Missing request body.");
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > limit) {
      await reader.cancel();
      fail(413, "The request is too large.");
    }
    chunks.push(value);
  }
  const data = Buffer.concat(chunks);
  try {
    if (!multipart) return JSON.parse(data.toString("utf8"));
    const form = await new Response(new Uint8Array(data), {
      headers: { "Content-Type": type },
    }).formData();
    return Object.fromEntries(form.entries());
  } catch {
    fail(400, "Malformed request. Check your input.");
  }
}
export const maxFile = 4000000;
export async function validateFile(file: File, pdf: boolean) {
  if (!file.size) fail(400, "Please select a nonempty file.");
  if (file.size > maxFile) fail(413, "Files must be 4 MB or smaller.");
  const bytes = Buffer.from(await file.slice(0, 1024).arrayBuffer());
  if (pdf) {
    const { available, settings } = await import("./control");
    const cfg = await settings();
    available(cfg, "pdf");
    if (file.size > cfg.fileMB * 1000000)
      fail(413, "File exceeds the configured upload limit.");
    if (
      file.type !== "application/pdf" ||
      !bytes.subarray(0, 5).equals(Buffer.from("%PDF-"))
    )
      fail(415, "A valid PDF is required.");
  } else {
    const signature = bytes.toString("latin1");
    const types: Record<string, boolean> = {
      "audio/wav":
        signature.startsWith("RIFF") && signature.slice(8, 12) === "WAVE",
      "audio/webm": bytes.length >= 4 && bytes.readUInt32BE(0) === 0x1a45dfa3,
      "audio/ogg": signature.startsWith("OggS"),
      "audio/mp4": signature.slice(4, 8) === "ftyp",
      "audio/mpeg":
        signature.startsWith("ID3") ||
        (bytes[0] === 255 && (bytes[1] & 224) === 224),
    };
    if (
      !Object.hasOwn(types, file.type.split(";")[0]) ||
      !types[file.type.split(";")[0]]
    )
      fail(415, "Unsupported audio format.");
  }
}
