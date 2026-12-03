CREATE TABLE "Receipt" (
    "id" SERIAL NOT NULL,
    "expenseId" INTEGER NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "uploadedById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Receipt_expenseId_idx"
ON "Receipt"("expenseId");

ALTER TABLE "Receipt"
ADD CONSTRAINT "Receipt_expenseId_fkey"
FOREIGN KEY ("expenseId") REFERENCES "Expense"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
