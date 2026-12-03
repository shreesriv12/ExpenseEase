import { prisma } from "../config/prisma.js";
import { httpError } from "../utils/httpError.js";
import { requireMembership } from "./groups.js";

export async function requireAdmin(groupId, userId) {
  const membership = await requireMembership(groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can perform this action");
  return membership;
}

export async function assertGroupWritable(groupId) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { archivedAt: true },
  });
  if (group?.archivedAt)
    throw httpError(409, "GROUP_ARCHIVED", "Archived groups are read-only");
}

export async function updateGroup(groupId, userId, data) {
  await requireAdmin(groupId, userId);
  await assertGroupWritable(groupId);
  return prisma.group.update({
    where: { id: groupId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
    },
    include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
  });
}

export async function setArchived(groupId, userId, archived) {
  await requireAdmin(groupId, userId);
  return prisma.group.update({
    where: { id: groupId },
    data: { archivedAt: archived ? new Date() : null },
    include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
  });
}

export async function deleteGroup(groupId, userId) {
  await requireAdmin(groupId, userId);
  await prisma.group.delete({ where: { id: groupId } });
}

export async function changeRole(groupId, actorId, userId, role) {
  await requireAdmin(groupId, actorId);
  if (!["ADMIN", "MEMBER"].includes(role))
    throw httpError(400, "VALIDATION_ERROR", "Role must be ADMIN or MEMBER");
  if (role === "MEMBER") {
    const admins = await prisma.groupMember.count({
      where: { groupId, role: "ADMIN" },
    });
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!membership)
      throw httpError(404, "NOT_FOUND", "Member not found");
    if (membership.role === "ADMIN" && admins <= 1)
      throw httpError(409, "LAST_ADMIN", "A group must keep at least one admin");
  }
  return prisma.groupMember.update({
    where: { groupId_userId: { groupId, userId } },
    data: { role },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export async function removeMember(groupId, actorId, userId) {
  const actor = await requireMembership(groupId, actorId);
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership)
    throw httpError(404, "NOT_FOUND", "Member not found");
  if (actorId !== userId && actor.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can remove other members");
  if (membership.role === "ADMIN") {
    const admins = await prisma.groupMember.count({
      where: { groupId, role: "ADMIN" },
    });
    if (admins <= 1)
      throw httpError(409, "LAST_ADMIN", "A group must keep at least one admin");
  }
  const [paid, split, from, to] = await Promise.all([
    prisma.expense.count({ where: { groupId, paidById: userId } }),
    prisma.expenseSplit.count({ where: { expense: { groupId }, userId } }),
    prisma.settlement.count({ where: { groupId, fromUserId: userId } }),
    prisma.settlement.count({ where: { groupId, toUserId: userId } }),
  ]);
  if (paid + split + from + to > 0)
    throw httpError(409, "MEMBER_HAS_FINANCIAL_HISTORY", "Member cannot be removed while financial records reference them");
  await prisma.groupMember.delete({
    where: { groupId_userId: { groupId, userId } },
  });
}
