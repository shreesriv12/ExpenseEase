import express from "express";
import { z } from "zod";
import { auth } from "../middleware/auth.js";
import { asyncRoute } from "../utils/asyncRoute.js";
import { httpError } from "../utils/httpError.js";
import {
  createRazorpayOrder,
  constructWebhookEvent,
  handleRazorpayWebhook,
  verifyCheckoutPayment,
} from "../services/payments.js";

const router = express.Router();
const id = (value) => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1)
    throw httpError(400, "VALIDATION_ERROR", "Invalid id");
  return parsed;
};

router.post(
  "/groups/:groupId/payments/checkout",
  express.json(),
  auth,
  asyncRoute(async (req, res) => {
    const input = z.object({
      fromUserId: z.number().int().positive(),
      toUserId: z.number().int().positive(),
      amountPaise: z.number().int().positive(),
      currencyCode: z.string().trim().min(3).max(3).optional(),
      note: z.string().trim().max(300).optional(),
    }).parse(req.body);
    const result = await createRazorpayOrder(
      id(req.params.groupId),
      req.user.id,
      input,
    );
    res.status(201).json(result);
  }),
);

router.post(
  "/payments/razorpay/verify",
  express.json(),
  auth,
  asyncRoute(async (req, res) => {
    const input = z.object({
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    }).parse(req.body);
    const payment = await verifyCheckoutPayment(req.user.id, input);
    res.json({ payment });
  }),
);

router.post(
  "/payments/razorpay/webhook",
  express.raw({ type: "application/json" }),
  asyncRoute(async (req, res) => {
    const signature = req.headers["x-razorpay-signature"];
    if (!signature)
      throw httpError(400, "INVALID_WEBHOOK", "Missing Razorpay signature");
    const event = constructWebhookEvent(req.body, signature);
    await handleRazorpayWebhook(event);
    res.json({ received: true });
  }),
);

export default router;
