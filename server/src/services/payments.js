import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";
import { assertGroupWritable } from "./groupAdmin.js";
import { normalizeCurrency } from "./currencies.js";

function paymentCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret)
    throw httpError(503, "PAYMENT_PROVIDER_NOT_CONFIGURED", "Razorpay is not configured");
  return { keyId, keySecret };
}

function signatureMatches(expected, actual) {
  if (typeof actual !== "string" || !/^[\da-f]{64}$/i.test(actual))
    return false;
  const expectedBuffer = Buffer.from(expected, "hex");
  const actualBuffer = Buffer.from(actual, "hex");
  return expectedBuffer.length === actualBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

export async function createRazorpayOrder(groupId, actorId, data) {
  await requireMembership(groupId, actorId);
  await assertGroupWritable(groupId);
  const { keyId, keySecret } = paymentCredentials();
  if (data.fromUserId !== actorId)
    throw httpError(403, "FORBIDDEN", "Only the paying member can start this payment");
  if (data.fromUserId === data.toUserId)
    throw httpError(400, "VALIDATION_ERROR", "Payer and payee must differ");
  if (!Number.isInteger(data.amountPaise) || data.amountPaise <= 0)
    throw httpError(400, "VALIDATION_ERROR", "Amount must be a positive integer");

  const members = await prisma.groupMember.findMany({
    where: { groupId, userId: { in: [data.fromUserId, data.toUserId] } },
  });
  if (members.length !== 2)
    throw httpError(400, "INVALID_MEMBER", "Payer and payee must be group members");

  const currencyCode = normalizeCurrency(data.currencyCode || "INR");
  let response;
  try {
    response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: data.amountPaise,
        currency: currencyCode,
        receipt: `ee-${crypto.randomUUID()}`,
        notes: {
          groupId: String(groupId),
          payerId: String(data.fromUserId),
          payeeId: String(data.toUserId),
          note: String(data.note || ""),
        },
      }),
    });
  } catch (error) {
    console.error("Razorpay order request failed", error);
    throw httpError(502, "PAYMENT_PROVIDER_ERROR", "Could not connect to Razorpay");
  }
  if (!response.ok) {
    let providerError;
    try {
      providerError = await response.json();
    } catch {
      providerError = null;
    }
    const code = providerError?.error?.code;
    const description = providerError?.error?.description;
    console.error("Razorpay rejected order creation", {
      status: response.status,
      code: typeof code === "string" ? code : undefined,
    });
    throw httpError(
      502,
      "PAYMENT_PROVIDER_ERROR",
      typeof description === "string"
        ? `Razorpay rejected the order: ${description.slice(0, 240)}`
        : `Razorpay could not create the order (HTTP ${response.status})`,
    );
  }
  const order = await response.json();
  if (!order?.id || order.amount !== data.amountPaise || order.currency !== currencyCode)
    throw httpError(502, "PAYMENT_PROVIDER_ERROR", "Razorpay returned an invalid order");

  const payment = await prisma.payment.create({
    data: {
      groupId,
      payerId: data.fromUserId,
      payeeId: data.toUserId,
      amountMinor: data.amountPaise,
      currencyCode,
      provider: "RAZORPAY",
      providerOrderId: order.id,
      status: "PENDING",
    },
  });
  return {
    payment,
    order: { id: order.id, amount: order.amount, currency: order.currency },
    keyId,
  };
}

async function completeRazorpayPayment(orderId, paymentId) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { providerOrderId: orderId },
    });
    if (!payment)
      throw httpError(404, "PAYMENT_NOT_FOUND", "Razorpay order was not found");
    if (payment.status === "COMPLETED") return payment;
    if (payment.status !== "PENDING")
      throw httpError(409, "PAYMENT_NOT_PENDING", "This payment is no longer pending");

    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: { status: "COMPLETED", providerPaymentId: paymentId },
    });
    if (!claimed.count)
      return tx.payment.findUnique({ where: { id: payment.id } });

    const settlement = await tx.settlement.create({
      data: {
        groupId: payment.groupId,
        fromUserId: payment.payerId,
        toUserId: payment.payeeId,
        amountPaise: payment.amountMinor,
        note: "Paid via Razorpay",
        currencyCode: payment.currencyCode,
      },
    });
    await tx.payment.update({
      where: { id: payment.id },
      data: { settlementId: settlement.id },
    });
    await tx.activity.create({
      data: {
        groupId: payment.groupId,
        actorId: payment.payerId,
        type: "SETTLEMENT_PAID",
        message: "Recorded Razorpay settlement payment",
      },
    });
    return { ...payment, status: "COMPLETED", providerPaymentId: paymentId, settlementId: settlement.id };
  });
}

export async function verifyCheckoutPayment(actorId, data) {
  const { keySecret } = paymentCredentials();
  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: data.razorpay_order_id },
  });
  if (!payment)
    throw httpError(404, "PAYMENT_NOT_FOUND", "Razorpay order was not found");
  if (payment.payerId !== actorId)
    throw httpError(403, "FORBIDDEN", "This payment belongs to another member");

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${data.razorpay_order_id}|${data.razorpay_payment_id}`)
    .digest("hex");
  if (!signatureMatches(expected, data.razorpay_signature))
    throw httpError(400, "INVALID_PAYMENT_SIGNATURE", "Razorpay payment signature is invalid");

  return completeRazorpayPayment(data.razorpay_order_id, data.razorpay_payment_id);
}

export function constructWebhookEvent(payload, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret)
    throw httpError(503, "WEBHOOK_NOT_CONFIGURED", "Razorpay webhook secret is not configured");
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  if (!signatureMatches(expected, signature))
    throw httpError(400, "INVALID_WEBHOOK", "Razorpay webhook signature is invalid");
  try {
    return JSON.parse(payload.toString("utf8"));
  } catch {
    throw httpError(400, "INVALID_WEBHOOK", "Razorpay webhook payload is invalid");
  }
}

export async function handleRazorpayWebhook(event) {
  if (!["payment.captured", "order.paid"].includes(event.event)) return;
  const payment = event.payload?.payment?.entity;
  const order = event.payload?.order?.entity;
  const orderId = payment?.order_id || order?.id;
  const paymentId = payment?.id;
  if (!orderId || !paymentId)
    throw httpError(400, "INVALID_WEBHOOK", "Razorpay payment details are missing");
  await completeRazorpayPayment(orderId, paymentId);
}
