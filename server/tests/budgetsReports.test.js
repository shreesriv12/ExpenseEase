import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  groupMember: { findUnique: vi.fn(), findMany: vi.fn() },
  expense: { findMany: vi.fn(), aggregate: vi.fn() },
  groupBudget: { findMany: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), delete: vi.fn() },
};

vi.mock("../src/config/prisma.js", () => ({ prisma }));
const budgets = await import("../src/services/budgetsAndReports.js");

beforeEach(() => vi.resetAllMocks());

describe("budgets and spending reports", () => {
  it("aggregates category totals and daily totals", async () => {
    prisma.groupMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    prisma.expense.findMany.mockResolvedValue([
      { category: "Food", amountPaise: 4000, date: new Date("2026-12-02T10:00:00Z") },
      { category: "Food", amountPaise: 2500, date: new Date("2026-12-02T12:00:00Z") },
      { category: "Travel", amountPaise: 9000, date: new Date("2026-12-03T10:00:00Z") },
    ]);
    prisma.groupBudget.findMany.mockResolvedValue([]);

    const report = await budgets.getSpendingReport(10, 7, { month: "2026-12" });
    expect(report.totalPaise).toBe(15500);
    expect(report.categories).toEqual([
      { category: "Travel", amountPaise: 9000 },
      { category: "Food", amountPaise: 6500 },
    ]);
    expect(report.daily[0]).toEqual({ date: "2026-12-02", amountPaise: 6500 });
  });

  it("requires an admin to set a budget", async () => {
    prisma.groupMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    await expect(budgets.setGroupBudget(10, 7, {
      category: "Food",
      limitPaise: 5000,
      month: "2026-12",
    })).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });
  });

  it("validates positive integer budget limits", async () => {
    prisma.groupMember.findUnique.mockResolvedValue({ role: "ADMIN" });
    await expect(budgets.setGroupBudget(10, 7, {
      category: "Food",
      limitPaise: -1,
      month: "2026-12",
    })).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
  });
});
