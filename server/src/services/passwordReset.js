import crypto from "node:crypto";
import bcrypt from "bcrypt";
import { prisma } from "../config/prisma.js";
import { httpError } from "../utils/httpError.js";
import { sendMail } from "../utils/mailer.js";

const TTL_MS = 30 * 60 * 1000;
const hash = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

export async function requestReset(email) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (!user) return;

  const token = crypto.randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hash(token),
      expiresAt: new Date(Date.now() + TTL_MS),
    },
  });
  const base = process.env.APP_URL || "http://localhost:5173";
  await sendMail({
    to: user.email,
    subject: "Reset your ExpenseEase password",
    text: `Use this link within 30 minutes:\n${base}/?resetToken=${token}`,
  });
}

export async function resetPassword(token, newPassword) {
  if (typeof newPassword !== "string" || newPassword.length < 8)
    throw httpError(400, "VALIDATION_ERROR", "Password must be at least 8 characters");
  if (!token)
    throw httpError(400, "VALIDATION_ERROR", "Reset token is required");

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hash(token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date())
    throw httpError(400, "INVALID_TOKEN", "Reset link is invalid or expired");

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);
}
