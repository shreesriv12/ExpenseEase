import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";
import { createNotifications } from "./notifications.js";

const monthStart = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.valueOf()))
    throw httpError(400, "VALIDATION_ERROR", "Invalid month");
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
};

export async function getSpendingReport(groupId, userId, query = {}) {
  await requireMembership(groupId, userId);
  const month = monthStart(query.month);
  const end = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
  const expenses = await prisma.expense.findMany({
    where: { groupId, date: { gte: month, lt: end } },
    include: { paidBy: { select: { id: true, name: true } } },
  });

  const categoryTotals = {};
  const dailyTotals = {};
  let totalPaise = 0;
  for (const expense of expenses) {
    categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amountPaise;
    const day = expense.date.toISOString().slice(0, 10);
    dailyTotals[day] = (dailyTotals[day] || 0) + expense.amountPaise;
    totalPaise += expense.amountPaise;
  }

  const budgets = await prisma.groupBudget.findMany({
    where: { groupId, month },
  });
  const budgetStatus = budgets.map((budget) => ({
    category: budget.category,
    limitPaise: budget.limitPaise,
    spentPaise: categoryTotals[budget.category] || 0,
    remainingPaise: budget.limitPaise - (categoryTotals[budget.category] || 0),
  }));

  return {
    month: month.toISOString().slice(0, 10),
    totalPaise,
    categories: Object.entries(categoryTotals)
      .map(([category, amountPaise]) => ({ category, amountPaise }))
      .sort((a, b) => b.amountPaise - a.amountPaise || a.category.localeCompare(b.category)),
    daily: Object.entries(dailyTotals)
      .map(([date, amountPaise]) => ({ date, amountPaise }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    budgets: budgetStatus,
  };
}

export async function setGroupBudget(groupId, userId, data) {
  const membership = await requireMembership(groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can manage budgets");
  if (!data.category?.trim())
    throw httpError(400, "VALIDATION_ERROR", "Category is required");
  if (!Number.isInteger(data.limitPaise) || data.limitPaise <= 0)
    throw httpError(400, "VALIDATION_ERROR", "Budget limit must be a positive integer");

  return prisma.groupBudget.upsert({
    where: {
      groupId_category_month: {
        groupId,
        category: data.category.trim(),
        month: monthStart(data.month),
      },
    },
    create: {
      groupId,
      category: data.category.trim(),
      limitPaise: data.limitPaise,
      month: monthStart(data.month),
    },
    update: { limitPaise: data.limitPaise },
  });
}

export async function deleteGroupBudget(groupId, userId, budgetId) {
  const membership = await requireMembership(groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can manage budgets");
  const budget = await prisma.groupBudget.findUnique({ where: { id: budgetId } });
  if (!budget || budget.groupId !== groupId)
    throw httpError(404, "NOT_FOUND", "Budget not found");
  await prisma.groupBudget.delete({ where: { id: budgetId } });
}

export async function checkBudgetAfterExpense(groupId, expense) {
  const month = new Date(expense.date);
  month.setUTCDate(1);
  month.setUTCHours(0, 0, 0, 0);
  const end = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
  const budget = await prisma.groupBudget.findUnique({
    where: {
      groupId_category_month: {
        groupId,
        category: expense.category,
        month,
      },
    },
  });
  if (!budget) return;
  const aggregate = await prisma.expense.aggregate({
    where: {
      groupId,
      category: expense.category,
      date: { gte: month, lt: end },
    },
    _sum: { amountPaise: true },
  });
  const spent = aggregate._sum.amountPaise || 0;
  if (spent > budget.limitPaise) {
    await createNotifications(
      (await prisma.groupMember.findMany({
        where: { groupId },
        select: { userId: true },
      })).map((member) => member.userId),
      "BUDGET_EXCEEDED",
      `Budget exceeded for ${expense.category}: ₹${(spent / 100).toFixed(2)} spent`,
    );
  }
}
