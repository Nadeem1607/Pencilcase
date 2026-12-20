import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import { todayKey } from "../lib/dates";
import {
  currencySymbol,
  formatMoney,
  formatRate,
  roundMoney,
} from "../lib/format";
import { fetchExchangeRate } from "../lib/rates";
import type { Sheet } from "../types";
import Modal from "./Modal";

export interface ConversionDraft {
  fromSheetId: string;
  toSheetId: string;
  date: string;
  fromAmount: number;
  rate: number;
  rateDate: string;
  note: string;
}

interface ConversionModalProps {
  sheets: Sheet[];
  initialFromSheetId?: string;
  onSave: (draft: ConversionDraft) => string | null;
  onClose: () => void;
}

type RateStatus = "idle" | "loading" | "fetched" | "manual" | "error";

export default function ConversionModal({
  sheets,
  initialFromSheetId,
  onSave,
  onClose,
}: ConversionModalProps) {
  const initialSource =
    sheets.find((sheet) => sheet.id === initialFromSheetId) ?? sheets[0] ?? null;
  const initialTarget =
    sheets.find((sheet) => sheet.id !== initialSource?.id) ?? null;

  const [fromSheetId, setFromSheetId] = useState(initialSource?.id ?? "");
  const [toSheetId, setToSheetId] = useState(initialTarget?.id ?? "");
  const [date, setDate] = useState(todayKey());
  const [amountDraft, setAmountDraft] = useState("");
  const [rateDraft, setRateDraft] = useState("");
  const [rateDate, setRateDate] = useState(todayKey());
  const [rateStatus, setRateStatus] = useState<RateStatus>("idle");
  const [rateMessage, setRateMessage] = useState("");
  const [note, setNote] = useState("Wire transfer");
  const [error, setError] = useState<string | null>(null);

  const fromSheet = sheets.find((sheet) => sheet.id === fromSheetId) ?? null;
  const toSheet = sheets.find((sheet) => sheet.id === toSheetId) ?? null;
  const fromCurrency = fromSheet?.currency || "USD";
  const toCurrency = toSheet?.currency || "USD";
  const fromAmount = Number(amountDraft);
  const rate = Number(rateDraft);
  const hasAmount = Number.isFinite(fromAmount) && fromAmount > 0;
  const hasRate = Number.isFinite(rate) && rate > 0;
  const converted = hasAmount && hasRate ? roundMoney(fromAmount * rate) : 0;
  const canConvert = sheets.length >= 2 && Boolean(fromSheet && toSheet);

  const targetOptions = useMemo(
    () => sheets.filter((sheet) => sheet.id !== fromSheetId),
    [sheets, fromSheetId],
  );

  function resetRate() {
    setRateDraft("");
    setRateStatus("idle");
    setRateMessage("");
  }

  function handleSourceChange(nextId: string) {
    setFromSheetId(nextId);
    if (toSheetId === nextId || !sheets.some((sheet) => sheet.id === toSheetId)) {
      setToSheetId(sheets.find((sheet) => sheet.id !== nextId)?.id ?? "");
    }
    setRateDate(date);
    resetRate();
    setError(null);
  }

  function handleTargetChange(nextId: string) {
    setToSheetId(nextId);
    setRateDate(date);
    resetRate();
    setError(null);
  }

  function handleDateChange(nextDate: string) {
    setDate(nextDate);
    setRateDate(nextDate);
    resetRate();
    setError(null);
  }

  function handleManualRate(value: string) {
    setRateDraft(value);
    setRateDate(date);
    setRateStatus(value.trim() ? "manual" : "idle");
    setRateMessage(value.trim() ? "Manual rate" : "");
    setError(null);
  }

  async function handleFetchRate() {
    if (!fromSheet || !toSheet) {
      setError("Choose both sheets first.");
      return;
    }
    if (!date) {
      setError("Pick the day you want the rate for.");
      return;
    }

    setRateStatus("loading");
    setRateMessage("");
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const result = await fetchExchangeRate(
        fromCurrency,
        toCurrency,
        date,
        controller.signal,
      );
      setRateDraft(String(result.rate));
      setRateDate(result.rateDate);
      setRateStatus("fetched");
      setRateMessage(`${result.source} · rate dated ${result.rateDate}`);
    } catch (fetchError) {
      setRateStatus("error");
      setRateMessage("");
      setError(
        `${
          fetchError instanceof Error ? fetchError.message : String(fetchError)
        }. You can type a rate manually instead.`,
      );
    } finally {
      window.clearTimeout(timer);
    }
  }

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (!canConvert || !fromSheet || !toSheet) {
      setError("Create two sheets first so the conversion has somewhere to go.");
      return;
    }
    if (!date) {
      setError("Pick a date for this conversion.");
      return;
    }
    if (!hasAmount) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (!hasRate) {
      setError("Fetch a rate for the date, or enter one manually.");
      return;
    }

    const problem = onSave({
      fromSheetId,
      toSheetId,
      date,
      fromAmount: roundMoney(fromAmount),
      rate,
      rateDate: rateDate || date,
      note: note.trim() || "Wire transfer",
    });
    if (problem) setError(problem);
  }

  return (
    <Modal
      title="Convert currency"
      eyebrow="Ledger transfer"
      size="md"
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        {!canConvert ? (
          <p className="inline-note">
            Make at least two sheets with different currencies first. A conversion
            records money leaving one sheet and arriving in another at the rate for
            the chosen day.
          </p>
        ) : null}

        <div className="form-row">
          <label className="field">
            <span className="field-label">From sheet</span>
            <select
              className="input select"
              value={fromSheetId}
              onChange={(event) => handleSourceChange(event.target.value)}
              disabled={sheets.length === 0}
            >
              {sheets.map((sheet) => (
                <option key={sheet.id} value={sheet.id}>
                  {sheet.emoji} {sheet.name} ({sheet.currency})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">To sheet</span>
            <select
              className="input select"
              value={toSheetId}
              onChange={(event) => handleTargetChange(event.target.value)}
              disabled={targetOptions.length === 0}
            >
              {targetOptions.map((sheet) => (
                <option key={sheet.id} value={sheet.id}>
                  {sheet.emoji} {sheet.name} ({sheet.currency})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row form-row-date">
          <label className="field">
            <span className="field-label">Date</span>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(event) => handleDateChange(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Amount ({fromCurrency})</span>
            <input
              className="input"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={amountDraft}
              onChange={(event) => {
                setAmountDraft(event.target.value);
                setError(null);
              }}
              placeholder="0.00"
            />
          </label>
          <label className="field">
            <span className="field-label">Rate</span>
            <input
              className="input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={rateDraft}
              onChange={(event) => handleManualRate(event.target.value)}
              placeholder="Fetch or type"
            />
          </label>
        </div>

        <div className="rate-panel">
          <div className="rate-panel-top">
            <div>
              <div className="field-label">Exchange rate for {date}</div>
              <div className="rate-pair">
                1 {fromCurrency} <ArrowLeftRight size={14} />{" "}
                {hasRate && fromCurrency !== toCurrency
                  ? `${formatRate(rate)} ${toCurrency}`
                  : fromCurrency === toCurrency
                    ? `1 ${toCurrency}`
                    : `? ${toCurrency}`}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-soft btn-small"
              onClick={() => void handleFetchRate()}
              disabled={!canConvert || rateStatus === "loading"}
            >
              {rateStatus === "loading" ? (
                <LoaderCircle size={14} className="spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              {rateStatus === "loading" ? "Fetching…" : "Fetch rate"}
            </button>
          </div>
          <p className="rate-note">
            {rateMessage ||
              "Rates come from Frankfurter's ECB reference data. Weekends and holidays use the latest published rate."}
          </p>
        </div>

        <div className="conversion-preview">
          <div className="conversion-preview-amounts">
            <span>
              {hasAmount ? formatMoney(fromAmount, fromCurrency) : `${currencySymbol(fromCurrency)}0`}
              <small>{fromCurrency}</small>
            </span>
            <ArrowRight size={17} aria-hidden="true" />
            <span>
              {converted > 0 ? formatMoney(converted, toCurrency) : `${currencySymbol(toCurrency)}0`}
              <small>{toCurrency}</small>
            </span>
          </div>
          <p className="field-hint">
            This adds an expense row to {fromSheet?.name ?? "the source sheet"} and
            an income row to {toSheet?.name ?? "the destination sheet"}, and shows
            the rate on both sheets.
          </p>
        </div>

        <label className="field">
          <span className="field-label">Note</span>
          <input
            className="input"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Wire transfer"
            maxLength={80}
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!canConvert}
          >
            Record conversion
          </button>
        </div>
      </form>
    </Modal>
  );
}
