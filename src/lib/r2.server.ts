import { AwsClient } from "aws4fetch";

/** Cloudflare R2 (S3-compatible) helper. Reads env inside each call. */
export function getR2() {
  const accountId = process.env["R2_ACCOUNT_ID"];
  const accessKeyId = process.env["R2_ACCESS_KEY_ID"];
  const secretAccessKey = process.env["R2_SECRET_ACCESS_KEY"];
  const bucket = process.env["R2_BUCKET_NAME"];
  const endpoint = process.env["R2_ENDPOINT"]?.trim();
  const jurisdiction = (process.env["R2_JURISDICTION"] ?? "eu").trim().toLowerCase();
  if ((!accountId && !endpoint) || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("Cloudflare R2 is not configured (R2_* env vars missing)");
  }
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  // Prefer the explicit S3 API endpoint from Cloudflare (e.g. https://<id>.eu.r2.cloudflarestorage.com).
  // Strip a trailing bucket segment if the endpoint was copied with it.
  let host: string;
  if (endpoint) {
    host = endpoint.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    if (host.endsWith(`/${bucket}`)) host = host.slice(0, -(bucket.length + 1));
  } else {
    const sub = jurisdiction && jurisdiction !== "default" ? `.${jurisdiction}` : "";
    host = `${accountId}${sub}.r2.cloudflarestorage.com`;
  }
  const base = `https://${host}/${bucket}`;
  return {
    async put(key: string, body: ArrayBuffer, contentType: string, onlyIfAbsent = false) {
      const res = await client.fetch(`${base}/${key}`, {
        method: "PUT",
        body,
        headers: { "Content-Type": contentType, ...(onlyIfAbsent ? { "If-None-Match": "*" } : {}) },
      });
      // Stable-id photo retries must never replace bytes from an earlier successful upload.
      if (onlyIfAbsent && res.status === 412) return;
      if (!res.ok) throw new Error(`R2 upload failed [${res.status}]: ${await res.text()}`);
    },
    async get(key: string) {
      return client.fetch(`${base}/${key}`);
    },
    async remove(key: string) {
      const res = await client.fetch(`${base}/${key}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`R2 delete failed [${res.status}]`);
    },
    /** Time-limited download link that works without our server in between. */
    async signedUrl(key: string, expiresInSeconds = 3600) {
      const url = new URL(`${base}/${key}`);
      url.searchParams.set("X-Amz-Expires", String(expiresInSeconds));
      const signed = await client.sign(url.toString(), { method: "GET", aws: { signQuery: true } });
      return signed.url;
    },
  };
}
