CREATE TYPE "ExpenseApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "ExpenseComment" (
    "id" SERIAL NOT NULL,
    "expenseId" INTEGER NOT NULL,
    "authorId" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExpenseComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ExpenseComment_expenseId_createdAt_idx"
ON "ExpenseComment"("expenseId", "createdAt");

ALTER TABLE "ExpenseComment"
ADD CONSTRAINT "ExpenseComment_expenseId_fkey"
FOREIGN KEY ("expenseId") REFERENCES "Expense"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ExpenseApproval" (
    "id" SERIAL NOT NULL,
    "expenseId" INTEGER NOT NULL,
    "reviewerId" INTEGER NOT NULL,
    "status" "ExpenseApprovalStatus" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ExpenseApproval_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExpenseApproval_expenseId_reviewerId_key"
ON "ExpenseApproval"("expenseId", "reviewerId");

CREATE INDEX "ExpenseApproval_expenseId_status_idx"
ON "ExpenseApproval"("expenseId", "status");

ALTER TABLE "ExpenseApproval"
ADD CONSTRAINT "ExpenseApproval_expenseId_fkey"
FOREIGN KEY ("expenseId") REFERENCES "Expense"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
