import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

import { isTauri } from "./backend";

export interface ExchangeRate {
  rate: number;
  rateDate: string;
  source: string;
}

const RATE_API = "https://api.frankfurter.dev/v1";

export async function fetchExchangeRate(
  fromCurrency: string,
  toCurrency: string,
  date: string,
  signal?: AbortSignal,
): Promise<ExchangeRate> {
  if (fromCurrency === toCurrency) {
    return { rate: 1, rateDate: date, source: "Same currency" };
  }

  const url = `${RATE_API}/${encodeURIComponent(date)}?base=${encodeURIComponent(
    fromCurrency,
  )}&symbols=${encodeURIComponent(toCurrency)}`;

  let response: Response;
  try {
    if (isTauri()) {
      response = await tauriFetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal,
        connectTimeout: 15000,
      });
    } else {
      response = await fetch(url, {
        signal,
        headers: { Accept: "application/json" },
      });
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The rate request timed out");
    }
    throw new Error("Could not reach the exchange-rate service");
  }

  if (!response.ok) {
    throw new Error(`Exchange-rate service returned ${response.status}`);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("Exchange-rate service returned an unreadable response");
  }

  const payload = data as { date?: unknown; rates?: Record<string, unknown> };
  const parsedRate = Number(payload.rates?.[toCurrency]);
  if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
    throw new Error(`No ${fromCurrency} → ${toCurrency} rate was available for that day`);
  }

  return {
    rate: parsedRate,
    rateDate: typeof payload.date === "string" ? payload.date : date,
    source: "Frankfurter / ECB reference rate",
  };
}
