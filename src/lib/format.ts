export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "JPY", label: "Japanese Yen", symbol: "¥" },
  { code: "AUD", label: "Australian Dollar", symbol: "A$" },
  { code: "CAD", label: "Canadian Dollar", symbol: "C$" },
  { code: "SGD", label: "Singapore Dollar", symbol: "S$" },
  { code: "AED", label: "UAE Dirham", symbol: "AED" },
  { code: "BRL", label: "Brazilian Real", symbol: "R$" },
];

export function currencySymbol(code: string): string {
  return CURRENCIES.find((currency) => currency.code === code)?.symbol ?? code;
}

export function roundMoney(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
}

export function formatRate(rate: number): string {
  const safe = Number.isFinite(rate) ? rate : 0;
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 6,
  }).format(safe);
}

const zeroDecimalCurrencies = new Set(["JPY"]);

export interface MoneyOptions {
  /** "auto" shows decimals only when the amount has cents. */
  decimals?: number | "auto";
  signed?: boolean;
}

/**
 * Formats a money amount. Negative amounts get a leading minus; with `signed`,
 * positive amounts get a leading plus (handy for net totals).
 */
export function formatMoney(
  amount: number,
  currency: string,
  options: MoneyOptions = {},
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const absolute = Math.abs(safe);
  let digits: number;
  if (zeroDecimalCurrencies.has(currency)) {
    digits = 0;
  } else if (options.decimals === "auto" || options.decimals === undefined) {
    digits = Number.isInteger(absolute) ? 0 : 2;
  } else {
    digits = options.decimals;
  }

  let formatted: string;
  try {
    formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(absolute);
  } catch {
    formatted = `${currencySymbol(currency)}${absolute.toFixed(digits)}`;
  }

  if (safe < 0) return `-${formatted}`;
  if (options.signed && safe > 0) return `+${formatted}`;
  return formatted;
}
