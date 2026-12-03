import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";
import { createNotifications } from "./notifications.js";

const getExpenseForMember = async (expenseId, userId) => {
  const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!expense)
    throw httpError(404, "NOT_FOUND", "Expense not found");
  await requireMembership(expense.groupId, userId);
  return expense;
};

export async function listExpenseCollaboration(expenseId, userId) {
  await getExpenseForMember(expenseId, userId);
  const [comments, approvals] = await Promise.all([
    prisma.expenseComment.findMany({
      where: { expenseId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.expenseApproval.findMany({
      where: { expenseId },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  return { comments, approvals };
}

export async function addExpenseComment(expenseId, authorId, body) {
  const expense = await getExpenseForMember(expenseId, authorId);
  if (typeof body !== "string" || !body.trim())
    throw httpError(400, "VALIDATION_ERROR", "Comment cannot be empty");
  if (body.trim().length > 1000)
    throw httpError(400, "VALIDATION_ERROR", "Comment is too long");
  const comment = await prisma.expenseComment.create({
    data: { expenseId, authorId, body: body.trim() },
  });
  const members = await prisma.groupMember.findMany({
    where: { groupId: expense.groupId },
    select: { userId: true },
  });
  await createNotifications(
    members.map((member) => member.userId).filter((userId) => userId !== authorId),
    "EXPENSE_COMMENT",
    `New comment on expense: ${expense.description}`,
  );
  return comment;
}

export async function deleteExpenseComment(commentId, userId) {
  const comment = await prisma.expenseComment.findUnique({ where: { id: commentId } });
  if (!comment)
    throw httpError(404, "NOT_FOUND", "Comment not found");
  const expense = await prisma.expense.findUnique({ where: { id: comment.expenseId } });
  const membership = await requireMembership(expense.groupId, userId);
  if (comment.authorId !== userId && membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only the author or group admin can delete this comment");
  await prisma.expenseComment.delete({ where: { id: commentId } });
}

export async function setExpenseApproval(expenseId, reviewerId, status, note) {
  const expense = await getExpenseForMember(expenseId, reviewerId);
  if (expense.createdById === reviewerId)
    throw httpError(403, "FORBIDDEN", "The expense creator cannot approve their own expense");
  if (!["APPROVED", "REJECTED"].includes(status))
    throw httpError(400, "VALIDATION_ERROR", "Status must be APPROVED or REJECTED");
  if (note !== undefined && (typeof note !== "string" || note.length > 300))
    throw httpError(400, "VALIDATION_ERROR", "Approval note is invalid");
  const approval = await prisma.expenseApproval.upsert({
    where: {
      expenseId_reviewerId: { expenseId, reviewerId },
    },
    create: {
      expenseId,
      reviewerId,
      status,
      note: note?.trim() || null,
    },
    update: {
      status,
      note: note?.trim() || null,
    },
  });
  await createNotifications(
    [expense.createdById],
    "EXPENSE_APPROVAL",
    `Expense ${status.toLowerCase()}: ${expense.description}`,
  );
  return approval;
}
