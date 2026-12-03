import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  expense: { findUnique: vi.fn() },
  groupMember: { findUnique: vi.fn(), findMany: vi.fn() },
  expenseComment: { findMany: vi.fn(), create: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
  expenseApproval: { findMany: vi.fn(), upsert: vi.fn() },
  notification: { createMany: vi.fn() },
};

vi.mock("../src/config/prisma.js", () => ({ prisma }));
const collaboration = await import("../src/services/expenseCollaboration.js");

beforeEach(() => vi.resetAllMocks());

describe("expense collaboration", () => {
  it("rejects empty comments", async () => {
    prisma.expense.findUnique.mockResolvedValue({ id: 3, groupId: 10, description: "Dinner" });
    prisma.groupMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    await expect(collaboration.addExpenseComment(3, 7, "  "))
      .rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
  });

  it("prevents expense creators from approving their own expense", async () => {
    prisma.expense.findUnique.mockResolvedValue({
      id: 3,
      groupId: 10,
      createdById: 7,
      description: "Dinner",
    });
    prisma.groupMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    await expect(collaboration.setExpenseApproval(3, 7, "APPROVED"))
      .rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("validates approval status", async () => {
    prisma.expense.findUnique.mockResolvedValue({
      id: 3,
      groupId: 10,
      createdById: 7,
      description: "Dinner",
    });
    prisma.groupMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    await expect(collaboration.setExpenseApproval(3, 8, "PENDING"))
      .rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
  });
});
