CREATE TABLE "GroupBudget" (
    "id" SERIAL NOT NULL,
    "groupId" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "limitPaise" INTEGER NOT NULL,
    "month" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GroupBudget_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "GroupBudget_groupId_month_idx"
ON "GroupBudget"("groupId", "month");

CREATE UNIQUE INDEX "GroupBudget_groupId_category_month_key"
ON "GroupBudget"("groupId", "category", "month");

ALTER TABLE "GroupBudget"
ADD CONSTRAINT "GroupBudget_groupId_fkey"
FOREIGN KEY ("groupId") REFERENCES "Group"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
