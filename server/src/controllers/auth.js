import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phoneNumber: u.phoneNumber || null,
});
const tokenFor = (u) =>
  jwt.sign(
    { id: u.id, email: u.email },
    process.env.JWT_SECRET || "change-me",
    { expiresIn: "7d" },
  );
const registerInput = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(200),
});
const loginInput = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});
export async function register(req, res) {
  const { name, email, password } = registerInput.parse(req.body);
  if (await prisma.user.findUnique({ where: { email } }))
    return res.status(409).json({
      error: { code: "DUPLICATE_EMAIL", message: "Email already registered" },
    });
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json({ user: publicUser(user), token: tokenFor(user) });
}
export async function login(req, res) {
  const { email, password } = loginInput.parse(req.body);
  const user = await prisma.user.findUnique({
    where: { email },
  });
  if (
    !user ||
    !(await bcrypt.compare(password || "", user.passwordHash))
  )
    return res.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect",
      },
    });
  res.json({ user: publicUser(user), token: tokenFor(user) });
}
export async function me(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user)
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "This account no longer exists. Please sign in again.",
      },
    });
  res.json({ user: publicUser(user) });
}

export async function updateProfile(req, res) {
  const input = z.object({
    name: z.string().trim().min(1).max(100),
    phoneNumber: z.preprocess(
      (value) => value === "" ? null : value,
      z.string().trim().regex(/^\+[1-9]\d{7,14}$/).nullable().optional(),
    ),
  }).parse(req.body);
  const data = { name: input.name };
  if (input.phoneNumber !== undefined) data.phoneNumber = input.phoneNumber;
  const user = await prisma.user.update({
    where: { id: req.user.id },
    data,
  });
  res.json({ user: publicUser(user) });
}

export async function changePassword(req, res) {
  const input = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(200),
  }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user)
    return res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "This account no longer exists" },
    });
  if (!(await bcrypt.compare(input.currentPassword, user.passwordHash)))
    return res.status(400).json({
      error: { code: "INVALID_PASSWORD", message: "Current password is incorrect" },
    });
  if (await bcrypt.compare(input.newPassword, user.passwordHash))
    return res.status(400).json({
      error: { code: "PASSWORD_REUSED", message: "New password must differ from the current password" },
    });
  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash: await bcrypt.hash(input.newPassword, 10) },
  });
  res.json({ message: "Password changed successfully" });
}

export async function deleteAccount(req, res) {
  const input = z.object({
    password: z.string().min(1),
  }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user)
    return res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "This account no longer exists" },
    });
  if (!(await bcrypt.compare(input.password, user.passwordHash)))
    return res.status(400).json({
      error: { code: "INVALID_PASSWORD", message: "Password is incorrect" },
    });

  const [
    createdGroups,
    paidExpenses,
    createdExpenses,
    expenseSplits,
    settlementsFrom,
    settlementsTo,
  ] = await Promise.all([
    prisma.group.count({ where: { createdById: req.user.id } }),
    prisma.expense.count({ where: { paidById: req.user.id } }),
    prisma.expense.count({ where: { createdById: req.user.id } }),
    prisma.expenseSplit.count({ where: { userId: req.user.id } }),
    prisma.settlement.count({ where: { fromUserId: req.user.id } }),
    prisma.settlement.count({ where: { toUserId: req.user.id } }),
  ]);
  if (
    createdGroups + paidExpenses + createdExpenses +
    expenseSplits + settlementsFrom + settlementsTo > 0
  )
    return res.status(409).json({
      error: {
        code: "ACCOUNT_HAS_FINANCIAL_HISTORY",
        message: "Delete or transfer financial records before deleting this account",
      },
    });

  await prisma.user.delete({ where: { id: req.user.id } });
  res.status(204).end();
}
