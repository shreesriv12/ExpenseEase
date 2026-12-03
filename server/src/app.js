import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { authRoutes } from "./routes/auth.js";
import { groupRoutes } from "./routes/groups.js";
import { expenseRoutes } from "./routes/expenses.js";
import { groupDataRoutes } from "./routes/groupData.js";
import { errors } from "./middleware/errors.js";
import finalBatchRoutes from "./routes/finalBatch.js";
import receiptRoutes from "./routes/receipts.js";
import paymentRoutes from "./routes/payments.js";
export const app = express();
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.tailwindcss.com",
          "https://checkout.razorpay.com",
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https://lh3.googleusercontent.com", "https://*.razorpay.com"],
        connectSrc: ["'self'", "https://*.razorpay.com"],
        frameSrc: ["'self'", "https://*.razorpay.com"],
        formAction: ["'self'", "https://*.razorpay.com"],
      },
    },
  }),
);
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.set("trust proxy", 1);
app.use("/api", paymentRoutes);
app.use(express.json());
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 60000,
    max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
    handler: (req, res) =>
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many attempts. Please wait a minute and try again.",
        },
      }),
  }),
  authRoutes,
);
app.use("/api", finalBatchRoutes);
app.use("/api", receiptRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api", expenseRoutes);
app.use("/api", groupDataRoutes);
const publicDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../public");
app.use(express.static(publicDirectory));
app.get("*", (req, res, next) => {
  if (req.accepts("html")) return res.sendFile(resolve(publicDirectory, "index.html"));
  next();
});
app.use(errors);
