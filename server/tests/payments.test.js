import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tx = {
  payment: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
  settlement: { create: vi.fn() },
  activity: { create: vi.fn() },
};
const prisma = {
  groupMember: { findMany: vi.fn() },
  payment: { create: vi.fn(), findUnique: vi.fn() },
  $transaction: vi.fn(),
};

vi.mock("../src/config/prisma.js", () => ({ prisma }));
vi.mock("../src/services/groups.js", () => ({ requireMembership: vi.fn() }));
vi.mock("../src/services/groupAdmin.js", () => ({ assertGroupWritable: vi.fn() }));

const payments = await import("../src/services/payments.js");

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_id");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "test-secret");
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "webhook-secret");
  prisma.groupMember.findMany.mockResolvedValue([{ userId: 1 }, { userId: 2 }]);
  prisma.payment.create.mockResolvedValue({ id: 8, providerOrderId: "order_test" });
  prisma.$transaction.mockImplementation((callback) => callback(tx));
  tx.payment.findUnique.mockResolvedValue({
    id: 8,
    groupId: 10,
    payerId: 1,
    payeeId: 2,
    amountMinor: 12500,
    currencyCode: "INR",
    status: "PENDING",
  });
  tx.payment.updateMany.mockResolvedValue({ count: 1 });
  tx.settlement.create.mockResolvedValue({ id: 9 });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Razorpay payments", () => {
  it("creates an order in minor units and saves the provider order id", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "order_test", amount: 12500, currency: "INR" }),
    });
    vi.stubGlobal("fetch", fetch);

    const result = await payments.createRazorpayOrder(10, 1, {
      fromUserId: 1,
      toUserId: 2,
      amountPaise: 12500,
      currencyCode: "inr",
    });

    expect(result.order).toEqual({ id: "order_test", amount: 12500, currency: "INR" });
    expect(result.keyId).toBe("rzp_test_id");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      amount: 12500,
      currency: "INR",
    });
    expect(prisma.payment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          provider: "RAZORPAY",
          providerOrderId: "order_test",
          status: "PENDING",
        }),
      }),
    );
  });

  it("only lets the signed-in payer create a Razorpay order", async () => {
    await expect(
      payments.createRazorpayOrder(10, 1, {
        fromUserId: 2,
        toUserId: 1,
        amountPaise: 12500,
      }),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("surfaces Razorpay's safe order rejection description", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: {
          code: "BAD_REQUEST_ERROR",
          description: "The amount must be at least 100 paise",
        },
      }),
    }));

    await expect(
      payments.createRazorpayOrder(10, 1, {
        fromUserId: 1,
        toUserId: 2,
        amountPaise: 50,
        currencyCode: "INR",
      }),
    ).rejects.toMatchObject({
      status: 502,
      code: "PAYMENT_PROVIDER_ERROR",
      message: "Razorpay rejected the order: The amount must be at least 100 paise",
    });
  });

  it("verifies the checkout signature before recording a settlement", async () => {
    const orderId = "order_test";
    const paymentId = "pay_test";
    const signature = crypto
      .createHmac("sha256", "test-secret")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    prisma.payment.findUnique.mockResolvedValue({
      id: 8,
      payerId: 1,
      status: "PENDING",
      providerOrderId: orderId,
    });

    const completed = await payments.verifyCheckoutPayment(1, {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    });

    expect(completed).toMatchObject({
      status: "COMPLETED",
      providerPaymentId: paymentId,
      settlementId: 9,
    });
    expect(tx.settlement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          groupId: 10,
          fromUserId: 1,
          toUserId: 2,
          amountPaise: 12500,
        }),
      }),
    );
  });

  it("rejects an invalid checkout signature without writing a settlement", async () => {
    prisma.payment.findUnique.mockResolvedValue({ id: 8, payerId: 1, status: "PENDING" });

    await expect(
      payments.verifyCheckoutPayment(1, {
        razorpay_order_id: "order_test",
        razorpay_payment_id: "pay_test",
        razorpay_signature: "invalid",
      }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_PAYMENT_SIGNATURE" });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("validates the Razorpay webhook signature before parsing its payload", () => {
    const payload = Buffer.from(JSON.stringify({ event: "payment.captured" }));
    const signature = crypto
      .createHmac("sha256", "webhook-secret")
      .update(payload)
      .digest("hex");

    expect(payments.constructWebhookEvent(payload, signature)).toEqual({
      event: "payment.captured",
    });
    expect(() => payments.constructWebhookEvent(payload, "invalid"))
      .toThrow("Razorpay webhook signature is invalid");
  });
});
