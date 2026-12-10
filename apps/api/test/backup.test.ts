import "./setup";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, test } from "node:test";
import { s3TargetFromEnv, sha256Hex, signPut, uploadObject } from "../src/lib/s3-upload";

// AWS's published Signature V4 example "PUT Object" (Amazon S3 API reference, sig-v4 header auth).
const awsExample = {
  target: { endpoint: "https://examplebucket.s3.amazonaws.com", region: "us-east-1", bucket: "examplebucket", accessKeyId: "AKIAIOSFODNN7EXAMPLE", secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" },
  payload: "Welcome to Amazon S3.",
  amzDate: "20130524T000000Z",
};

describe("off-site backup upload", () => {
  test("signs a PUT exactly like AWS's published example", () => {
    const payloadHash = sha256Hex(awsExample.payload);
    const authorization = signPut({
      target: awsExample.target,
      path: "/test%24file.text",
      payloadHash,
      amzDate: awsExample.amzDate,
      headers: {
        Date: "Fri, 24 May 2013 00:00:00 GMT",
        Host: "examplebucket.s3.amazonaws.com",
        "x-amz-date": awsExample.amzDate,
        "x-amz-storage-class": "REDUCED_REDUNDANCY",
        "x-amz-content-sha256": payloadHash,
      },
    });
    assert.match(authorization, /SignedHeaders=date;host;x-amz-content-sha256;x-amz-date;x-amz-storage-class,/);
    assert.match(authorization, /Signature=98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd$/);
  });

  test("is not configured without a bucket and keys", () => {
    assert.equal(s3TargetFromEnv({ BACKUP_S3_ENDPOINT: "https://r2.example" }), null);
  });

  test("uploads to the bucket path with the checksum as metadata, and fails loudly on errors", async () => {
    const seen: { method?: string; url?: string; sha?: string; bytes: number }[] = [];
    let status = 200;
    const server = createServer((request, response) => {
      let bytes = 0;
      request.on("data", (chunk: Buffer) => (bytes += chunk.length));
      request.on("end", () => {
        seen.push({ method: request.method, url: request.url, sha: String(request.headers["x-amz-meta-sha256"]), bytes });
        response.writeHead(status).end(status === 200 ? "" : "AccessDenied");
      });
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const target = { endpoint, region: "auto", bucket: "cmp-backups", accessKeyId: "k", secretAccessKey: "s" };
    try {
      const body = Buffer.from("dump bytes");
      assert.equal(await uploadObject(target, "cmp/one.dump", body), sha256Hex(body));
      assert.deepEqual(seen[0], { method: "PUT", url: "/cmp-backups/cmp/one.dump", sha: sha256Hex(body), bytes: body.length });
      status = 403;
      await assert.rejects(uploadObject(target, "cmp/two.dump", body), /Backup upload failed \(403\)/);
    } finally {
      server.close();
    }
  });
});
