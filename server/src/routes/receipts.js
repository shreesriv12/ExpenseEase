import { Router } from "express";
import multer from "multer";
import { auth } from "../middleware/auth.js";
import { asyncRoute } from "../utils/asyncRoute.js";
import { httpError } from "../utils/httpError.js";
import * as receipts from "../services/receipts.js";

const router = Router();
router.use(auth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

const expenseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1)
    throw httpError(400, "VALIDATION_ERROR", "Invalid expense id");
  return id;
};
const receiptId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1)
    throw httpError(400, "VALIDATION_ERROR", "Invalid receipt id");
  return id;
};

router.post("/expenses/:expenseId/receipts", upload.single("receipt"), asyncRoute(async (req, res) => {
  const result = await receipts.uploadReceipt(
    expenseId(req.params.expenseId),
    req.user.id,
    req.file,
  );
  res.status(201).json(result);
}));

router.get("/expenses/:expenseId/receipts", asyncRoute(async (req, res) => {
  res.json({
    receipts: await receipts.listReceipts(expenseId(req.params.expenseId), req.user.id),
  });
}));

router.get("/receipts/:receiptId/download", asyncRoute(async (req, res) => {
  const { receipt, content } = await receipts.downloadReceipt(
    receiptId(req.params.receiptId),
    req.user.id,
  );
  res.setHeader("Content-Type", receipt.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${receipt.filename.replace(/[\r\n"]/g, "")}"`);
  res.send(content);
}));

router.delete("/receipts/:receiptId", asyncRoute(async (req, res) => {
  await receipts.deleteReceipt(receiptId(req.params.receiptId), req.user.id);
  res.status(204).end();
}));

export default router;
