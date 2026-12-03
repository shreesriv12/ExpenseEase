import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  groupMember: {
    findUnique: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  group: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  expense: { count: vi.fn() },
  expenseSplit: { count: vi.fn() },
  settlement: { count: vi.fn() },
};

vi.mock("../src/config/prisma.js", () => ({ prisma }));
const admin = await import("../src/services/groupAdmin.js");

beforeEach(() => vi.resetAllMocks());

describe("group administration", () => {
  it("blocks the last admin from becoming a member", async () => {
    prisma.groupMember.findUnique
      .mockResolvedValueOnce({ role: "ADMIN" })
      .mockResolvedValueOnce({ role: "ADMIN" });
    prisma.groupMember.count.mockResolvedValue(1);

    await expect(admin.changeRole(1, 2, 2, "MEMBER"))
      .rejects.toMatchObject({ code: "LAST_ADMIN", status: 409 });
  });

  it("blocks removing a member referenced by expense history", async () => {
    prisma.groupMember.findUnique
      .mockResolvedValueOnce({ role: "ADMIN" })
      .mockResolvedValueOnce({ role: "MEMBER" });
    prisma.expense.count.mockResolvedValue(1);
    prisma.expenseSplit.count.mockResolvedValue(0);
    prisma.settlement.count.mockResolvedValue(0);

    await expect(admin.removeMember(1, 2, 3))
      .rejects.toMatchObject({
        code: "MEMBER_HAS_FINANCIAL_HISTORY",
        status: 409,
      });
  });

  it("blocks mutations for archived groups", async () => {
    prisma.groupMember.findUnique.mockResolvedValue({ role: "ADMIN" });
    prisma.group.findUnique.mockResolvedValue({ archivedAt: new Date() });

    await expect(admin.updateGroup(1, 2, { name: "Changed" }))
      .rejects.toMatchObject({ code: "GROUP_ARCHIVED", status: 409 });
  });

  it("requires membership for removing the current member", async () => {
    prisma.groupMember.findUnique
      .mockResolvedValueOnce({ role: "MEMBER" })
      .mockResolvedValueOnce({ role: "MEMBER" });
    prisma.expense.count.mockResolvedValue(0);
    prisma.expenseSplit.count.mockResolvedValue(0);
    prisma.settlement.count.mockResolvedValue(0);
    prisma.groupMember.delete.mockResolvedValue({});
    await expect(admin.removeMember(1, 2, 2)).resolves.toBeUndefined();
  });
});
