import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getR2 } from "./r2.server";

const mock = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("aws4fetch", () => ({ AwsClient: class { fetch = mock.fetch; } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("R2_ACCOUNT_ID", "test-account");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test-secret");
  vi.stubEnv("R2_BUCKET_NAME", "test-bucket");
  vi.stubEnv("R2_ENDPOINT", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("insert-only staff photo files", () => {
  it("sends a create-only upload and treats an existing object as a successful retry", async () => {
    mock.fetch.mockResolvedValue(new Response(null, { status: 412 }));
    await expect(getR2().put("private/photo.png", new ArrayBuffer(1), "image/png", true)).resolves.toBeUndefined();
    expect(mock.fetch.mock.calls[0]?.[1].headers).toMatchObject({ "If-None-Match": "*", "Content-Type": "image/png" });
  });
  it("still rejects real upload errors so the offline queue retains the image", async () => {
    mock.fetch.mockResolvedValue(new Response("unavailable", { status: 503 }));
    await expect(getR2().put("private/photo.png", new ArrayBuffer(1), "image/png", true)).rejects.toThrow("R2 upload failed [503]");
  });
  it("preserves existing replacement behavior for non-photo uploads", async () => {
    mock.fetch.mockResolvedValue(new Response(null, { status: 200 }));
    await getR2().put("public/avatar.png", new ArrayBuffer(1), "image/png");
    expect(mock.fetch.mock.calls[0]?.[1].headers).not.toHaveProperty("If-None-Match");
  });
});