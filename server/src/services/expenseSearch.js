import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";

export async function searchExpenses(groupId, userId, query) {
  await requireMembership(groupId, userId);
  const page = Math.max(1, Number.parseInt(query.page || "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(query.pageSize || "20", 10) || 20));
  const where = { groupId };

  if (query.search)
    where.description = { contains: String(query.search), mode: "insensitive" };
  if (query.category)
    where.category = { equals: String(query.category) };
  if (query.paidById) {
    const paidById = Number(query.paidById);
    if (!Number.isInteger(paidById) || paidById < 1)
      throw httpError(400, "VALIDATION_ERROR", "Invalid paidById");
    where.paidById = paidById;
  }
  if (query.from || query.to) {
    where.date = {};
    if (query.from) {
      const from = new Date(query.from);
      if (Number.isNaN(from.valueOf()))
        throw httpError(400, "VALIDATION_ERROR", "Invalid from date");
      where.date.gte = from;
    }
    if (query.to) {
      const to = new Date(query.to);
      if (Number.isNaN(to.valueOf()))
        throw httpError(400, "VALIDATION_ERROR", "Invalid to date");
      where.date.lte = to;
    }
  }

  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: { paidBy: { select: { id: true, name: true } }, splits: true },
      orderBy: [{ date: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.expense.count({ where }),
  ]);
  return { expenses, pagination: { page, pageSize, total } };
}
