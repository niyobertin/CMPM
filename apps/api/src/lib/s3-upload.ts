import { createHash, createHmac } from "node:crypto";

/**
 * Uploads one file to S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2) with a
 * Signature V4 PUT. Small on purpose: backups are the only thing we upload this way.
 */
export type S3Target = { endpoint: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string };

export function s3TargetFromEnv(env = process.env): S3Target | null {
  const { BACKUP_S3_ENDPOINT, BACKUP_S3_REGION, BACKUP_S3_BUCKET, BACKUP_S3_ACCESS_KEY_ID, BACKUP_S3_SECRET_ACCESS_KEY } = env;
  if (!BACKUP_S3_ENDPOINT || !BACKUP_S3_BUCKET || !BACKUP_S3_ACCESS_KEY_ID || !BACKUP_S3_SECRET_ACCESS_KEY) return null;
  return {
    endpoint: BACKUP_S3_ENDPOINT.replace(/\/+$/, ""),
    region: BACKUP_S3_REGION || "auto",
    bucket: BACKUP_S3_BUCKET,
    accessKeyId: BACKUP_S3_ACCESS_KEY_ID,
    secretAccessKey: BACKUP_S3_SECRET_ACCESS_KEY,
  };
}

export const sha256Hex = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();

/** Path-style object path, each segment URI-encoded as Signature V4 expects. */
function objectPath(bucket: string, key: string): string {
  return `/${[bucket, ...key.split("/")].map(encodeURIComponent).join("/")}`;
}

type SignInput = { target: S3Target; path: string; headers: Record<string, string>; payloadHash: string; amzDate: string };

/** The Authorization header value for a PUT (AWS Signature Version 4). */
export function signPut({ target, path, headers, payloadHash, amzDate }: SignInput): string {
  const names = Object.keys(headers).map((name) => name.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value.trim()]));
  const canonicalHeaders = names.map((name) => `${name}:${lower[name]}\n`).join("");
  const signedHeaders = names.join(";");
  const canonicalRequest = ["PUT", path, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const date = amzDate.slice(0, 8);
  const scope = `${date}/${target.region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");
  const signingKey = ["s3", "aws4_request"].reduce((key, part) => hmac(key, part), hmac(hmac(`AWS4${target.secretAccessKey}`, date), target.region));
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  return `AWS4-HMAC-SHA256 Credential=${target.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

/** PUTs `body` at `key`; the SHA-256 is signed and stored as metadata so the copy can be verified later. */
export async function uploadObject(target: S3Target, key: string, body: Buffer, now = new Date()): Promise<string> {
  const path = objectPath(target.bucket, key);
  const payloadHash = sha256Hex(body);
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const headers = { host: new URL(target.endpoint).host, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate, "x-amz-meta-sha256": payloadHash };
  const authorization = signPut({ target, path, headers, payloadHash, amzDate });
  const response = await fetch(`${target.endpoint}${path}`, { method: "PUT", headers: { ...headers, authorization }, body: new Uint8Array(body) });
  if (!response.ok) throw new Error(`Backup upload failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
  return payloadHash;
}
