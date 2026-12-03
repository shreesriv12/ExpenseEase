import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../config/prisma.js";
import { httpError } from "../utils/httpError.js";
import { sendSms } from "./twilio.js";
import { requireMembership } from "./groups.js";

const UPLOAD_DIRECTORY = path.resolve(process.cwd(), "uploads", "receipts");
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const maxBytes = 5 * 1024 * 1024;
const cloudinarySettingsPresent = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUDINARY_API_KEY ||
    process.env.CLOUDINARY_API_SECRET,
  );
const cloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET,
  );

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function uploadToCloudinary(file, resourceType, publicId) {
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "expenseease/receipts",
        public_id: publicId,
        resource_type: resourceType,
        type: "authenticated",
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      },
    );
    stream.end(file.buffer);
  });
}

async function removeCloudinaryFile(storageKey, resourceType) {
  configureCloudinary();
  const result = await cloudinary.uploader.destroy(storageKey, {
    resource_type: resourceType,
    type: "authenticated",
  });
  if (result.result !== "ok" && result.result !== "not found")
    throw new Error(`Cloudinary delete failed: ${result.result}`);
}

export async function uploadReceipt(expenseId, userId, file) {
  if (!file)
    throw httpError(400, "VALIDATION_ERROR", "Receipt file is required");
  if (!allowedTypes.has(file.mimetype))
    throw httpError(400, "INVALID_FILE_TYPE", "Only JPEG, PNG, WebP, and PDF files are accepted");
  if (file.size > maxBytes)
    throw httpError(400, "FILE_TOO_LARGE", "Receipt must be 5 MB or smaller");

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: {
      group: {
        include: {
          members: { include: { user: { select: { id: true, name: true, phoneNumber: true } } } },
        },
      },
    },
  });
  if (!expense)
    throw httpError(404, "NOT_FOUND", "Expense not found");
  const membership = await requireMembership(expense.groupId, userId);
  if (
    expense.createdById !== userId &&
    expense.paidById !== userId &&
    membership.role !== "ADMIN"
  )
    throw httpError(403, "FORBIDDEN", "Only the payer, creator, or group admin can upload receipts");
  if (cloudinarySettingsPresent() && !cloudinaryConfigured())
    throw httpError(500, "CLOUDINARY_CONFIG_INVALID", "All Cloudinary credentials must be configured");

  const extension = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
  }[file.mimetype];
  let storageKey;
  let storageProvider = "LOCAL";
  let resourceType = null;
  if (cloudinaryConfigured()) {
    resourceType = file.mimetype === "application/pdf" ? "raw" : "image";
    const publicId = `${crypto.randomUUID()}${resourceType === "raw" ? extension : ""}`;
    try {
      const uploaded = await uploadToCloudinary(file, resourceType, publicId);
      storageKey = uploaded.public_id;
    } catch (error) {
      console.error("Cloudinary receipt upload failed", error);
      throw httpError(502, "RECEIPT_STORAGE_FAILED", "Receipt could not be uploaded");
    }
    storageProvider = "CLOUDINARY";
  } else {
    await mkdir(UPLOAD_DIRECTORY, { recursive: true });
    storageKey = `${crypto.randomUUID()}${extension}`;
    await writeFile(path.join(UPLOAD_DIRECTORY, storageKey), file.buffer);
  }

  let receipt;
  try {
    receipt = await prisma.receipt.create({
      data: {
        expenseId,
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey,
        storageProvider,
        resourceType,
        uploadedById: userId,
      },
    });
  } catch (error) {
    if (storageProvider === "CLOUDINARY") {
      try {
        await removeCloudinaryFile(storageKey, resourceType);
      } catch (cleanupError) {
        console.error("Cloudinary receipt cleanup failed", cleanupError);
      }
    } else {
      await unlink(path.join(UPLOAD_DIRECTORY, storageKey)).catch((cleanupError) => {
        console.error("Local receipt cleanup failed", cleanupError);
      });
    }
    throw error;
  }

  const uploader = expense.group.members.find((member) => member.userId === userId)?.user;
  const otherMembers = expense.group.members
    .filter((member) => member.userId !== userId)
    .map((member) => member.user);
  const recipients = otherMembers.filter((member) => member.phoneNumber);
  const baseUrl = process.env.APP_URL || "http://localhost:5173";
  const smsResults = await Promise.allSettled(
    recipients.map((recipient) =>
      sendSms({
        to: recipient.phoneNumber,
        body: `${uploader?.name || "A group member"} added a receipt for "${expense.description}" in ${expense.group.name}. Open ExpenseEase: ${baseUrl}`,
      }),
    ),
  );
  const smsNotificationWarning =
    recipients.length < otherMembers.length ||
    smsResults.some((result) => result.status === "rejected" || result.value !== true);
  smsResults.forEach((result, index) => {
    if (result.status === "rejected")
      console.error(`Receipt SMS notification failed for group member ${recipients[index].id}`, result.reason);
  });
  return {
    receipt: {
      id: receipt.id,
      filename: receipt.filename,
      mimeType: receipt.mimeType,
      sizeBytes: receipt.sizeBytes,
      uploadedById: receipt.uploadedById,
      createdAt: receipt.createdAt,
    },
    smsNotificationWarning,
  };
}

export async function listReceipts(expenseId, userId) {
  const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!expense)
    throw httpError(404, "NOT_FOUND", "Expense not found");
  await requireMembership(expense.groupId, userId);
  return prisma.receipt.findMany({
    where: { expenseId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      filename: true,
      mimeType: true,
      sizeBytes: true,
      uploadedById: true,
      createdAt: true,
    },
  });
}

export async function getReceipt(receiptId, userId) {
  const receipt = await prisma.receipt.findUnique({
    where: { id: receiptId },
    include: { expense: true },
  });
  if (!receipt)
    throw httpError(404, "NOT_FOUND", "Receipt not found");
  await requireMembership(receipt.expense.groupId, userId);
  return receipt;
}

export async function downloadReceipt(receiptId, userId) {
  const receipt = await getReceipt(receiptId, userId);
  if (receipt.storageProvider !== "CLOUDINARY") {
    return {
      receipt,
      content: await readFile(path.join(UPLOAD_DIRECTORY, receipt.storageKey)),
    };
  }

  configureCloudinary();
  const url = cloudinary.url(receipt.storageKey, {
    resource_type: receipt.resourceType,
    type: "authenticated",
    sign_url: true,
    secure: true,
  });
  const response = await fetch(url);
  if (!response.ok)
    throw httpError(502, "RECEIPT_STORAGE_FAILED", "Receipt could not be downloaded");
  return { receipt, content: Buffer.from(await response.arrayBuffer()) };
}

export async function deleteReceipt(receiptId, userId) {
  const receipt = await prisma.receipt.findUnique({
    where: { id: receiptId },
    include: { expense: true },
  });
  if (!receipt)
    throw httpError(404, "NOT_FOUND", "Receipt not found");
  const membership = await requireMembership(receipt.expense.groupId, userId);
  if (receipt.uploadedById !== userId && membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only the uploader or group admin can delete this receipt");

  if (receipt.storageProvider === "CLOUDINARY")
    await removeCloudinaryFile(receipt.storageKey, receipt.resourceType);
  await prisma.receipt.delete({ where: { id: receiptId } });
  if (receipt.storageProvider !== "CLOUDINARY")
    await unlink(path.join(UPLOAD_DIRECTORY, receipt.storageKey)).catch((error) => {
      console.error("Local receipt cleanup failed", error);
    });
}
