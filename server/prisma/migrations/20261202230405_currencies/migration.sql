ALTER TABLE "Group"
ADD COLUMN "currencyCode" TEXT NOT NULL DEFAULT 'INR';

ALTER TABLE "Expense"
ADD COLUMN "currencyCode" TEXT NOT NULL DEFAULT 'INR',
ADD COLUMN "originalAmountMinor" INTEGER,
ADD COLUMN "exchangeRateMicros" INTEGER;

ALTER TABLE "Settlement"
ADD COLUMN "currencyCode" TEXT NOT NULL DEFAULT 'INR',
ADD COLUMN "originalAmountMinor" INTEGER,
ADD COLUMN "exchangeRateMicros" INTEGER;

CREATE TABLE "ExchangeRate" (
    "id" SERIAL NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "baseCurrencyCode" TEXT NOT NULL,
    "rateMicros" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ExchangeRate_baseCurrencyCode_idx"
ON "ExchangeRate"("baseCurrencyCode");

CREATE UNIQUE INDEX "ExchangeRate_currencyCode_baseCurrencyCode_key"
ON "ExchangeRate"("currencyCode", "baseCurrencyCode");

INSERT INTO "ExchangeRate" ("currencyCode", "baseCurrencyCode", "rateMicros", "updatedAt")
VALUES
  ('INR', 'INR', 1000000, CURRENT_TIMESTAMP),
  ('USD', 'INR', 83000000, CURRENT_TIMESTAMP),
  ('EUR', 'INR', 90000000, CURRENT_TIMESTAMP),
  ('GBP', 'INR', 105000000, CURRENT_TIMESTAMP);
