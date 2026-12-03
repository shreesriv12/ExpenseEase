import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";

export async function createNotifications(userIds, type, message) {
  const ids = [...new Set(userIds)];
  if (!ids.length) return [];
  return prisma.notification.createMany({
    data: ids.map((userId) => ({ userId, type, message })),
  });
}

export async function listNotifications(userId) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markNotificationRead(userId, notificationId) {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });
  if (!notification)
    throw httpError(404, "NOT_FOUND", "Notification not found");
  if (notification.userId !== userId)
    throw httpError(403, "FORBIDDEN", "Notification belongs to another user");
  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
}

export async function markAllNotificationsRead(userId) {
  return prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function requireMemberForNotification(groupId, userId) {
  await requireMembership(groupId, userId);
}
