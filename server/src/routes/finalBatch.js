import { Router } from "express";
import { z } from "zod";
import { asyncRoute } from "../utils/asyncRoute.js";
import { auth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { httpError } from "../utils/httpError.js";
import * as admin from "../services/groupAdmin.js";
import { searchExpenses } from "../services/expenseSearch.js";
import { groupExpensesCsv } from "../services/reports.js";
import { requestReset, resetPassword } from "../services/passwordReset.js";
import * as notifications from "../services/notifications.js";
import * as recurring from "../services/recurringExpenses.js";
import * as budgets from "../services/budgetsAndReports.js";
import * as currencies from "../services/currencies.js";
import { createSpendingPdf } from "../services/pdfReports.js";
import * as collaboration from "../services/expenseCollaboration.js";

const router = Router();
const id = (value, name = "id") => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1)
    throw httpError(400, "VALIDATION_ERROR", `Invalid ${name}`);
  return parsed;
};
const groupInput = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
});
const recurringInput = z.object({
  description: z.string().trim().min(1).max(200),
  amountPaise: z.number().int().positive(),
  category: z.string().trim().min(1).max(50),
  paidById: z.number().int().positive(),
  splitType: z.enum(["EQUAL", "EXACT", "PERCENT"]),
  participants: z.array(z.object({
    userId: z.number().int().positive(),
    sharePaise: z.number().int().nonnegative().optional(),
    percent: z.number().int().nonnegative().optional(),
  })).min(1),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
  nextRunAt: z.string().datetime(),
});
const budgetInput = z.object({
  category: z.string().trim().min(1).max(50),
  limitPaise: z.number().int().positive(),
  month: z.string().min(1).optional(),
});
const currencyInput = z.object({
  currencyCode: z.string().trim().min(3).max(3),
});
const exchangeRateInput = z.object({
  baseCurrencyCode: z.string().trim().min(3).max(3).optional(),
  currencyCode: z.string().trim().min(3).max(3),
  rateMicros: z.number().int().positive(),
});

router.post("/auth/forgot-password", authLimiter, asyncRoute(async (req, res) => {
  if (!req.body?.email) throw httpError(400, "VALIDATION_ERROR", "Email is required");
  await requestReset(req.body.email);
  res.json({ message: "If that email exists, a reset link has been sent." });
}));

router.post("/auth/reset-password", authLimiter, asyncRoute(async (req, res) => {
  const { token, password } = req.body ?? {};
  await resetPassword(token, password);
  res.json({ message: "Password updated. You can log in now." });
}));

router.use(auth);

router.get("/expenses/:expenseId/collaboration", asyncRoute(async (req, res) => {
  res.json(await collaboration.listExpenseCollaboration(
    id(req.params.expenseId, "expenseId"),
    req.user.id,
  ));
}));

router.post("/expenses/:expenseId/comments", asyncRoute(async (req, res) => {
  const comment = await collaboration.addExpenseComment(
    id(req.params.expenseId, "expenseId"),
    req.user.id,
    req.body?.body,
  );
  res.status(201).json({ comment });
}));

router.delete("/expense-comments/:commentId", asyncRoute(async (req, res) => {
  await collaboration.deleteExpenseComment(
    id(req.params.commentId, "commentId"),
    req.user.id,
  );
  res.status(204).end();
}));

router.put("/expenses/:expenseId/approval", asyncRoute(async (req, res) => {
  const approval = await collaboration.setExpenseApproval(
    id(req.params.expenseId, "expenseId"),
    req.user.id,
    req.body?.status,
    req.body?.note,
  );
  res.json({ approval });
}));

router.put("/groups/:groupId/currency", asyncRoute(async (req, res) => {
  const input = currencyInput.parse(req.body);
  res.json({
    group: await currencies.setGroupCurrency(
      id(req.params.groupId, "groupId"),
      req.user.id,
      input.currencyCode,
    ),
  });
}));

router.put("/exchange-rates", asyncRoute(async (req, res) => {
  const input = exchangeRateInput.parse(req.body);
  res.json({
    rate: await currencies.setExchangeRate(
      input.baseCurrencyCode || "INR",
      input.currencyCode,
      input.rateMicros,
    ),
  });
}));

router.get("/groups/:groupId/spending-report", asyncRoute(async (req, res) => {
  res.json(await budgets.getSpendingReport(
    id(req.params.groupId, "groupId"),
    req.user.id,
    req.query,
  ));
}));

router.get("/groups/:groupId/spending-report.pdf", asyncRoute(async (req, res) => {
  const pdf = await createSpendingPdf(
    id(req.params.groupId, "groupId"),
    req.user.id,
    req.query,
  );
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="group-${req.params.groupId}-spending-${req.query.month || "current"}.pdf"`,
  );
  res.send(pdf);
}));

router.put("/groups/:groupId/budgets", asyncRoute(async (req, res) => {
  res.json({
    budget: await budgets.setGroupBudget(
      id(req.params.groupId, "groupId"),
      req.user.id,
      budgetInput.parse(req.body),
    ),
  });
}));

router.delete("/groups/:groupId/budgets/:budgetId", asyncRoute(async (req, res) => {
  await budgets.deleteGroupBudget(
    id(req.params.groupId, "groupId"),
    req.user.id,
    id(req.params.budgetId, "budgetId"),
  );
  res.status(204).end();
}));

router.get("/notifications", asyncRoute(async (req, res) => {
  res.json({ notifications: await notifications.listNotifications(req.user.id) });
}));

router.patch("/notifications/:notificationId/read", asyncRoute(async (req, res) => {
  res.json({
    notification: await notifications.markNotificationRead(
      req.user.id,
      id(req.params.notificationId, "notificationId"),
    ),
  });
}));

router.post("/notifications/read-all", asyncRoute(async (req, res) => {
  res.json({ result: await notifications.markAllNotificationsRead(req.user.id) });
}));

router.get("/groups/:groupId/recurring-expenses", asyncRoute(async (req, res) => {
  res.json({
    recurringExpenses: await recurring.listRecurringExpenses(
      id(req.params.groupId, "groupId"),
      req.user.id,
    ),
  });
}));

router.post("/groups/:groupId/recurring-expenses", asyncRoute(async (req, res) => {
  const schedule = await recurring.createRecurringExpense(
    id(req.params.groupId, "groupId"),
    req.user.id,
    recurringInput.parse(req.body),
  );
  res.status(201).json({ recurringExpense: schedule });
}));

router.patch("/recurring-expenses/:id", asyncRoute(async (req, res) => {
  if (typeof req.body?.active !== "boolean")
    throw httpError(400, "VALIDATION_ERROR", "active must be a boolean");
  res.json({
    recurringExpense: await recurring.updateRecurringExpense(
      id(req.params.id),
      req.user.id,
      req.body.active,
    ),
  });
}));

router.delete("/recurring-expenses/:id", asyncRoute(async (req, res) => {
  await recurring.deleteRecurringExpense(id(req.params.id), req.user.id);
  res.status(204).end();
}));

router.put("/groups/:groupId", asyncRoute(async (req, res) => {
  const group = await admin.updateGroup(
    id(req.params.groupId, "groupId"),
    req.user.id,
    groupInput.parse(req.body),
  );
  res.json({ group });
}));

router.delete("/groups/:groupId", asyncRoute(async (req, res) => {
  await admin.deleteGroup(id(req.params.groupId, "groupId"), req.user.id);
  res.status(204).end();
}));

router.post("/groups/:groupId/archive", asyncRoute(async (req, res) => {
  const group = await admin.setArchived(id(req.params.groupId, "groupId"), req.user.id, true);
  res.json({ group });
}));

router.post("/groups/:groupId/unarchive", asyncRoute(async (req, res) => {
  const group = await admin.setArchived(id(req.params.groupId, "groupId"), req.user.id, false);
  res.json({ group });
}));

router.patch("/groups/:groupId/members/:userId/role", asyncRoute(async (req, res) => {
  const membership = await admin.changeRole(
    id(req.params.groupId, "groupId"),
    req.user.id,
    id(req.params.userId, "userId"),
    req.body?.role,
  );
  res.json({ membership });
}));

router.delete("/groups/:groupId/members/:userId", asyncRoute(async (req, res) => {
  await admin.removeMember(
    id(req.params.groupId, "groupId"),
    req.user.id,
    id(req.params.userId, "userId"),
  );
  res.status(204).end();
}));

router.get("/groups/:groupId/expenses/search", asyncRoute(async (req, res) => {
  res.json(await searchExpenses(
    id(req.params.groupId, "groupId"),
    req.user.id,
    req.query,
  ));
}));

router.get("/groups/:groupId/export.csv", asyncRoute(async (req, res) => {
  const csv = await groupExpensesCsv(id(req.params.groupId, "groupId"), req.user.id);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="group-${req.params.groupId}.csv"`);
  res.send(csv);
}));

export default router;
