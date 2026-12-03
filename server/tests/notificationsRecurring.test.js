import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  notification: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    createMany: vi.fn(),
  },
  recurringExpense: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
  },
};

vi.mock("../src/config/prisma.js", () => ({ prisma }));
const notifications = await import("../src/services/notifications.js");

beforeEach(() => vi.resetAllMocks());

describe("notifications", () => {
  it("lists notifications newest first", async () => {
    prisma.notification.findMany.mockResolvedValue([
      { id: 2, message: "Second" },
      { id: 1, message: "First" },
    ]);
    await expect(notifications.listNotifications(7)).resolves.toHaveLength(2);
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 7 },
        orderBy: { createdAt: "desc" },
      }),
    );
  });

  it("deduplicates notification recipients", async () => {
    prisma.notification.createMany.mockResolvedValue({ count: 2 });
    await notifications.createNotifications([2, 2, 3], "EXPENSE_CREATED", "Added");
    expect(prisma.notification.createMany).toHaveBeenCalledWith({
      data: [
        { userId: 2, type: "EXPENSE_CREATED", message: "Added" },
        { userId: 3, type: "EXPENSE_CREATED", message: "Added" },
      ],
    });
  });

  it("rejects a notification owned by another user", async () => {
    prisma.notification.findUnique.mockResolvedValue({ id: 5, userId: 9 });
    await expect(notifications.markNotificationRead(7, 5)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });
});
