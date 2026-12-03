import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  expense: { findUnique: vi.fn() },
  groupMember: { findUnique: vi.fn() },
  receipt: { create: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), delete: vi.fn() },
};
const fileSystem = {
  mkdir: vi.fn(),
  readFile: vi.fn(),
  unlink: vi.fn(),
  writeFile: vi.fn(),
};
const sendSms = vi.fn();

vi.mock("../src/config/prisma.js", () => ({ prisma }));
vi.mock("node:fs/promises", () => fileSystem);
vi.mock("../src/services/twilio.js", () => ({ sendSms }));

const receipts = await import("../src/services/receipts.js");

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
  vi.stubEnv("CLOUDINARY_API_KEY", "");
  vi.stubEnv("CLOUDINARY_API_SECRET", "");
  prisma.expense.findUnique.mockResolvedValue({
    id: 21,
    groupId: 3,
    createdById: 7,
    paidById: 9,
    description: "Dinner",
    group: {
      name: "Trip",
      members: [
        { userId: 7, user: { id: 7, name: "Asha", phoneNumber: "+14155550123" } },
        { userId: 9, user: { id: 9, name: "Ben", phoneNumber: "+14155550124" } },
        { userId: 12, user: { id: 12, name: "Chris", phoneNumber: "+14155550125" } },
      ],
    },
  });
  prisma.groupMember.findUnique.mockResolvedValue({ role: "MEMBER" });
  prisma.receipt.create.mockResolvedValue({ id: 42, filename: "dinner.jpg" });
  sendSms.mockResolvedValue(true);
});

describe("receipt service", () => {
  it("allows the payer to upload and texts other group members", async () => {
    const result = await receipts.uploadReceipt(21, 9, {
      originalname: "dinner.jpg",
      mimetype: "image/jpeg",
      size: 12,
      buffer: Buffer.from("receipt"),
    });

    expect(result).toEqual({
      receipt: expect.objectContaining({ id: 42, filename: "dinner.jpg" }),
      smsNotificationWarning: false,
    });
    expect(prisma.receipt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          uploadedById: 9,
          storageProvider: "LOCAL",
          mimeType: "image/jpeg",
        }),
      }),
    );
    expect(sendSms).toHaveBeenCalledTimes(2);
    expect(sendSms).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "+14155550123",
        body: expect.stringContaining("Dinner"),
      }),
    );
    expect(sendSms).not.toHaveBeenCalledWith(
      expect.objectContaining({ to: "+14155550124" }),
    );
  });

  it("rejects a member who did not pay, create, or administer the expense", async () => {
    await expect(
      receipts.uploadReceipt(21, 12, {
        originalname: "dinner.jpg",
        mimetype: "image/jpeg",
        size: 12,
        buffer: Buffer.from("receipt"),
      }),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
    expect(prisma.receipt.create).not.toHaveBeenCalled();
  });
});
