import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";
import { calculateSplits } from "./splits.js";
import { createNotifications } from "./notifications.js";

const frequencies = ["DAILY", "WEEKLY", "MONTHLY"];

function nextOccurrence(date, frequency) {
  const next = new Date(date);
  if (frequency === "DAILY") next.setUTCDate(next.getUTCDate() + 1);
  if (frequency === "WEEKLY") next.setUTCDate(next.getUTCDate() + 7);
  if (frequency === "MONTHLY") next.setUTCMonth(next.getUTCMonth() + 1);
  return next;
}

export async function listRecurringExpenses(groupId, userId) {
  await requireMembership(groupId, userId);
  return prisma.recurringExpense.findMany({
    where: { groupId },
    orderBy: { nextRunAt: "asc" },
  });
}

export async function createRecurringExpense(groupId, userId, data) {
  const membership = await requireMembership(groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can create recurring expenses");
  if (!frequencies.includes(data.frequency))
    throw httpError(400, "VALIDATION_ERROR", "Invalid recurrence frequency");
  const ids = [...new Set([data.paidById, ...data.participants.map((p) => p.userId)])];
  const members = await prisma.groupMember.findMany({
    where: { groupId, userId: { in: ids } },
  });
  if (members.length !== ids.length)
    throw httpError(400, "INVALID_MEMBER", "Payer and participants must be group members");
  try {
    calculateSplits(data.amountPaise, data.splitType, data.participants);
  } catch (error) {
    throw httpError(400, "INVALID_SPLIT", error.message);
  }
  const nextRunAt = new Date(data.nextRunAt);
  if (Number.isNaN(nextRunAt.valueOf()) || nextRunAt <= new Date())
    throw httpError(400, "VALIDATION_ERROR", "Next run must be in the future");
  return prisma.recurringExpense.create({
    data: {
      groupId,
      createdById: userId,
      description: data.description,
      amountPaise: data.amountPaise,
      category: data.category,
      paidById: data.paidById,
      splitType: data.splitType,
      participants: data.participants,
      frequency: data.frequency,
      nextRunAt,
    },
  });
}

export async function updateRecurringExpense(id, userId, active) {
  const recurring = await prisma.recurringExpense.findUnique({ where: { id } });
  if (!recurring)
    throw httpError(404, "NOT_FOUND", "Recurring expense not found");
  const membership = await requireMembership(recurring.groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can update recurring expenses");
  return prisma.recurringExpense.update({
    where: { id },
    data: { active },
  });
}

export async function deleteRecurringExpense(id, userId) {
  const recurring = await prisma.recurringExpense.findUnique({ where: { id } });
  if (!recurring)
    throw httpError(404, "NOT_FOUND", "Recurring expense not found");
  const membership = await requireMembership(recurring.groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can delete recurring expenses");
  await prisma.recurringExpense.delete({ where: { id } });
}

export async function processDueRecurringExpenses(now = new Date()) {
  const due = await prisma.recurringExpense.findMany({
    where: { active: true, nextRunAt: { lte: now } },
  });
  let created = 0;
  for (const item of due) {
    const participants = Array.isArray(item.participants) ? item.participants : [];
    const splits = calculateSplits(item.amountPaise, item.splitType, participants);
    await prisma.$transaction(async (tx) => {
      await tx.expense.create({
        data: {
          groupId: item.groupId,
          description: item.description,
          amountPaise: item.amountPaise,
          category: item.category,
          date: item.nextRunAt,
          paidById: item.paidById,
          createdById: item.createdById,
          splitType: item.splitType,
          splits: {
            create: splits.map((split) => ({
              userId: split.userId,
              sharePaise: split.sharePaise,
              percent: item.splitType === "PERCENT"
                ? participants.find((p) => p.userId === split.userId)?.percent ?? null
                : null,
            })),
          },
        },
      });
      await tx.activity.create({
        data: {
          groupId: item.groupId,
          actorId: item.createdById,
          type: "RECURRING_EXPENSE_CREATED",
          message: `Created recurring expense: ${item.description}`,
        },
      });
      await tx.recurringExpense.update({
        where: { id: item.id },
        data: { nextRunAt: nextOccurrence(item.nextRunAt, item.frequency) },
      });
    });
    const memberIds = await prisma.groupMember.findMany({
      where: { groupId: item.groupId },
      select: { userId: true },
    });
    await createNotifications(
      memberIds.map((member) => member.userId),
      "RECURRING_EXPENSE_CREATED",
      `Recurring expense added: ${item.description}`,
    );
    created++;
  }
  return { created };
}
