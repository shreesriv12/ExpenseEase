CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');

CREATE TABLE "Payment" (
    "id" SERIAL NOT NULL,
    "settlementId" INTEGER,
    "groupId" INTEGER NOT NULL,
    "payerId" INTEGER NOT NULL,
    "payeeId" INTEGER NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'STRIPE',
    "providerPaymentId" TEXT,
    "checkoutSessionId" TEXT NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Payment_settlementId_key"
ON "Payment"("settlementId");

CREATE UNIQUE INDEX "Payment_providerPaymentId_key"
ON "Payment"("providerPaymentId");

CREATE UNIQUE INDEX "Payment_checkoutSessionId_key"
ON "Payment"("checkoutSessionId");

ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_settlementId_fkey"
FOREIGN KEY ("settlementId") REFERENCES "Settlement"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
