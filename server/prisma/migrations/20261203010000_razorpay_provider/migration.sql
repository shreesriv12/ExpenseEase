ALTER TABLE "Payment"
RENAME COLUMN "checkoutSessionId" TO "providerOrderId";

ALTER INDEX "Payment_checkoutSessionId_key"
RENAME TO "Payment_providerOrderId_key";

ALTER TABLE "Payment"
ALTER COLUMN "provider" SET DEFAULT 'RAZORPAY';

UPDATE "Payment"
SET "status" = 'FAILED'
WHERE "provider" = 'STRIPE' AND "status" = 'PENDING';
