import { prisma } from "../config/prisma.js";
import { requireMembership } from "./groups.js";
import { httpError } from "../utils/httpError.js";

export const SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP"];

export function normalizeCurrency(code) {
  const normalized = String(code || "INR").trim().toUpperCase();
  if (!SUPPORTED_CURRENCIES.includes(normalized))
    throw httpError(400, "INVALID_CURRENCY", "Unsupported currency");
  return normalized;
}

export function convertMinorUnits(amountMinor, rateMicros) {
  if (!Number.isInteger(amountMinor) || amountMinor < 0)
    throw httpError(400, "VALIDATION_ERROR", "Amount must be an integer minor-unit value");
  if (!Number.isInteger(rateMicros) || rateMicros <= 0)
    throw httpError(400, "VALIDATION_ERROR", "Invalid exchange rate");
  return Math.round((amountMinor * rateMicros) / 1_000_000);
}

export async function getRate(currencyCode, baseCurrencyCode = "INR") {
  currencyCode = normalizeCurrency(currencyCode);
  baseCurrencyCode = normalizeCurrency(baseCurrencyCode);
  if (currencyCode === baseCurrencyCode)
    return { currencyCode, baseCurrencyCode, rateMicros: 1_000_000 };
  const rate = await prisma.exchangeRate.findUnique({
    where: {
      currencyCode_baseCurrencyCode: { currencyCode, baseCurrencyCode },
    },
  });
  if (!rate)
    throw httpError(409, "EXCHANGE_RATE_REQUIRED", `No ${currencyCode}->${baseCurrencyCode} exchange rate configured`);
  return rate;
}

export async function setExchangeRate(baseCurrencyCode, code, rateMicros) {
  const currencyCode = normalizeCurrency(code);
  baseCurrencyCode = normalizeCurrency(baseCurrencyCode);
  if (!Number.isInteger(rateMicros) || rateMicros <= 0)
    throw httpError(400, "VALIDATION_ERROR", "Exchange rate must be a positive integer");
  return prisma.exchangeRate.upsert({
    where: {
      currencyCode_baseCurrencyCode: { currencyCode, baseCurrencyCode },
    },
    create: { currencyCode, baseCurrencyCode, rateMicros },
    update: { rateMicros },
  });
}

export async function setGroupCurrency(groupId, userId, currencyCode) {
  const membership = await requireMembership(groupId, userId);
  if (membership.role !== "ADMIN")
    throw httpError(403, "FORBIDDEN", "Only group admins can change the group currency");
  currencyCode = normalizeCurrency(currencyCode);
  return prisma.group.update({
    where: { id: groupId },
    data: { currencyCode },
  });
}

export async function convertToGroupCurrency(groupId, currencyCode, amountMinor) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { currencyCode: true },
  });
  if (!group)
    throw httpError(404, "NOT_FOUND", "Group not found");
  const normalizedCode = normalizeCurrency(currencyCode);
  const rate = await getRate(normalizedCode, normalizeCurrency(group.currencyCode));
  return {
    currencyCode: normalizedCode,
    originalAmountMinor: amountMinor,
    exchangeRateMicros: rate.rateMicros,
    baseAmountMinor: convertMinorUnits(amountMinor, rate.rateMicros),
  };
}
