import PDFDocument from "pdfkit";
import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { getSpendingReport } from "./budgetsAndReports.js";

const money = (paise, currencyCode = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode,
  }).format(paise / 100);

export async function createSpendingPdf(groupId, userId, query = {}) {
  await requireMembership(groupId, userId);
  const [group, report] = await Promise.all([
    prisma.group.findUnique({
      where: { id: groupId },
      select: { name: true, currencyCode: true },
    }),
    getSpendingReport(groupId, userId, query),
  ]);

  const doc = new PDFDocument({ margin: 50, size: "A4" });
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const finished = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.fontSize(20).text("ExpenseEase Spending Report", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Group: ${group?.name || `Group ${groupId}`}`);
  doc.text(`Month: ${report.month}`);
  doc.text(`Generated: ${new Date().toISOString()}`);
  doc.moveDown();
  doc.fontSize(16).text(`Total: ${money(report.totalPaise, group?.currencyCode)}`);
  doc.moveDown();

  doc.fontSize(14).text("Category breakdown");
  doc.moveDown(0.4);
  if (!report.categories.length) {
    doc.fontSize(11).text("No expenses recorded for this month.");
  } else {
    for (const category of report.categories) {
      doc.fontSize(11).text(
        `${category.category}: ${money(category.amountPaise, group?.currencyCode)}`,
      );
    }
  }

  if (report.budgets.length) {
    doc.moveDown();
    doc.fontSize(14).text("Budgets");
    doc.moveDown(0.4);
    for (const budget of report.budgets) {
      doc.fontSize(11).text(
        `${budget.category}: ${money(budget.spentPaise, group?.currencyCode)} of ${money(budget.limitPaise, group?.currencyCode)}`,
      );
    }
  }

  doc.end();
  return finished;
}
