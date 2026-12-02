/**
 * Smoke test for Neon Object Storage.
 *
 * Usage (from the repo root):
 *   node --env-file=.env.local scripts/neon-storage-smoke.mjs [bucket]
 *
 * Uploads a small text object, lists the prefix, downloads it again, and fails
 * if the round-tripped content does not match. Credentials come from the
 * AWS_* variables that `neon deploy` writes into .env.local.
 */
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

const bucket = process.argv[2] ?? "uploads";
const key = "smoke-test/hello-neon.txt";
const uploadedAt = new Date().toISOString();
const body = [
  "Hello from Neon Object Storage!",
  `bucket: ${bucket}`,
  `key: ${key}`,
  `uploaded_at: ${uploadedAt}`,
  "",
].join("\n");

const files = new Files({ adapter: neon({ bucket }) });

const uploaded = await files.upload(key, body, {
  contentType: "text/plain; charset=utf-8",
});
console.log(
  "UPLOAD ok:",
  JSON.stringify({ key: uploaded.key ?? key, size: uploaded.size, etag: uploaded.etag })
);

const page = await files.list({ prefix: "smoke-test/" });
console.log(
  "LIST items:",
  JSON.stringify(
    page.items.map((item) => ({
      key: item.key,
      size: item.size,
      contentType: item.contentType,
    })),
    null,
    2
  )
);

const stored = await files.download(key);
const text = await stored.text();
console.log("DOWNLOAD bytes:", Buffer.byteLength(text, "utf8"));
console.log("CONTENT-START");
console.log(text.trimEnd());
console.log("CONTENT-END");

if (text !== body) {
  throw new Error("Round-trip mismatch: downloaded content differs from uploaded content");
}
console.log("ROUNDTRIP ok: downloaded content matches uploaded content");
