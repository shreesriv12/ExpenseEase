import { afterEach, describe, expect, it, vi } from "vitest";

const twilio = await import("../src/services/twilio.js");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Twilio SMS service", () => {
  it("uses the configured messaging service and E.164 destination", async () => {
    vi.stubEnv("TWILIO_ACCOUNT_SID", "ACtest");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "test-token");
    vi.stubEnv("TWILIO_MESSAGING_SERVICE_SID", "MGtest");
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetch);

    await expect(
      twilio.sendSms({ to: "+14155550123", body: "Receipt uploaded" }),
    ).resolves.toBe(true);

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/ACtest/Messages.json");
    expect(options.headers.Authorization).toBe(
      `Basic ${Buffer.from("ACtest:test-token").toString("base64")}`,
    );
    expect(options.body.get("To")).toBe("+14155550123");
    expect(options.body.get("MessagingServiceSid")).toBe("MGtest");
  });

  it("does not make a request when Twilio is unconfigured", async () => {
    vi.stubEnv("TWILIO_ACCOUNT_SID", "");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "");
    vi.stubEnv("TWILIO_MESSAGING_SERVICE_SID", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);

    await expect(
      twilio.sendSms({ to: "+14155550123", body: "Receipt uploaded" }),
    ).resolves.toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a failed provider response without exposing response content", async () => {
    vi.stubEnv("TWILIO_ACCOUNT_SID", "ACtest");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "test-token");
    vi.stubEnv("TWILIO_MESSAGING_SERVICE_SID", "MGtest");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));

    await expect(
      twilio.sendSms({ to: "+14155550123", body: "Receipt uploaded" }),
    ).rejects.toThrow("Twilio rejected the SMS request (HTTP 401)");
  });
});
