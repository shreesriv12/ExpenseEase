import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";

const csvValue = (value) => {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export async function groupExpensesCsv(groupId, userId) {
  await requireMembership(groupId, userId);
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { name: true },
  });
  const expenses = await prisma.expense.findMany({
    where: { groupId },
    include: {
      paidBy: { select: { name: true } },
      splits: { include: { user: { select: { name: true } } } },
    },
    orderBy: [{ date: "asc" }, { id: "asc" }],
  });
  const header = ["Group", "Date", "Description", "Category", "Amount (Paise)", "Paid By", "Split Type", "Participant", "Share (Paise)", "Percent"];
  const rows = [header.join(",")];
  for (const expense of expenses) {
    for (const split of expense.splits) {
      rows.push([
        group?.name,
        expense.date.toISOString(),
        expense.description,
        expense.category,
        expense.amountPaise,
        expense.paidBy.name,
        expense.splitType,
        split.user.name,
        split.sharePaise,
        split.percent ?? "",
      ].map(csvValue).join(","));
    }
  }
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}
