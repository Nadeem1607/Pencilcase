import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

import { accent, type AccentId } from "../lib/accents";
import {
  currencySymbol,
  formatMoney,
  formatRate,
} from "../lib/format";
import { todayKey } from "../lib/dates";
import type { Conversion, Entry, Sheet } from "../types";
import { EmptySketch, Squiggle } from "./PencilDoodles";

interface LedgerViewProps {
  sheets: Sheet[];
  entries: Entry[];
  conversions: Conversion[];
  selectedSheetId: string;
  onSelectSheet: (sheetId: string) => void;
  onAddSheet: () => void;
  onEditSheet: (sheet: Sheet) => void;
  onDeleteSheet: (sheet: Sheet) => void;
  onAddEntry: (sheetId: string) => string;
  onUpdateEntry: (entryId: string, patch: Partial<Entry>) => void;
  onDeleteEntry: (entry: Entry) => void;
  onOpenConversion: (fromSheetId?: string) => void;
  onDeleteConversion: (conversion: Conversion) => void;
}

const CATEGORIES = [
  "Food",
  "Housing",
  "Transport",
  "Salary",
  "Freelance",
  "Subscriptions",
  "Shopping",
  "Bills",
  "Fun",
  "Health",
  "Education",
  "Supplies",
  "Other",
];

const RADAR_COLORS: AccentId[] = [
  "yellow",
  "pink",
  "mint",
  "sky",
  "lavender",
  "orange",
];

interface AmountCellProps {
  value: number;
  onCommit: (amount: number) => void;
  label: string;
}

/** Keeps a local draft so typing "12.5" never gets swallowed by Number("12."). */
function AmountCell({ value, onCommit, label }: AmountCellProps) {
  const [draft, setDraft] = useState(value === 0 ? "" : String(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setDraft(value === 0 ? "" : String(value));
  }, [value]);

  return (
    <input
      className="cell-input cell-amount"
      type="number"
      inputMode="decimal"
      min="0"
      step="0.01"
      value={draft}
      placeholder="0.00"
      aria-label={label}
      onFocus={(event) => {
        focused.current = true;
        event.currentTarget.select();
      }}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        const parsed = Number(raw);
        if (raw === "") onCommit(0);
        else if (Number.isFinite(parsed)) onCommit(Math.abs(parsed));
      }}
      onBlur={() => {
        focused.current = false;
        const parsed = Number(draft);
        if (!draft || !Number.isFinite(parsed) || parsed === 0) {
          setDraft("");
          onCommit(0);
        } else {
          const clean = Math.round(Math.abs(parsed) * 100) / 100;
          setDraft(String(clean));
          onCommit(clean);
        }
      }}
    />
  );
}

export default function LedgerView({
  sheets,
  entries,
  conversions,
  selectedSheetId,
  onSelectSheet,
  onAddSheet,
  onEditSheet,
  onDeleteSheet,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onOpenConversion,
  onDeleteConversion,
}: LedgerViewProps) {
  const selectedSheet =
    sheets.find((sheet) => sheet.id === selectedSheetId) ?? sheets[0] ?? null;
  const currency = selectedSheet?.currency || "USD";

  const sheetConversions = useMemo(() => {
    if (!selectedSheet) return [];
    return conversions
      .filter(
        (conversion) =>
          conversion.fromSheetId === selectedSheet.id ||
          conversion.toSheetId === selectedSheet.id,
      )
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      );
  }, [conversions, selectedSheet]);

  const sheetEntries = useMemo(() => {
    if (!selectedSheet) return [];
    return entries
      .filter((entry) => entry.sheetId === selectedSheet.id)
      .sort(
        (a, b) =>
          (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99") ||
          a.createdAt.localeCompare(b.createdAt),
      );
  }, [entries, selectedSheet]);

  const incomeEntries = sheetEntries.filter((entry) => entry.kind === "income");
  const expenseEntries = sheetEntries.filter((entry) => entry.kind === "expense");
  const income = incomeEntries.reduce((total, entry) => total + entry.amount, 0);
  const expense = expenseEntries.reduce((total, entry) => total + entry.amount, 0);
  const net = income - expense;

  const categoryRows = useMemo(() => {
    const totals = new Map<string, number>();
    for (const entry of expenseEntries) {
      const name = entry.category.trim() || "Uncategorised";
      totals.set(name, (totals.get(name) ?? 0) + entry.amount);
    }
    const sorted = [...totals.entries()]
      .filter(([, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return sorted.map(([name, amount]) => ({
      name,
      amount,
      percent: expense > 0 ? (amount / expense) * 100 : 0,
    }));
  }, [expenseEntries, expense]);

  const insightText = (() => {
    if (sheetEntries.length === 0) {
      return "Add a few rows and I'll doodle some insights here.";
    }
    if (net > 0 && income > 0) {
      const kept = Math.round((net / income) * 100);
      return `You're keeping ${kept}% of what came in this sheet. Look at you go.`;
    }
    if (net < 0) {
      return "A little red this round — it happens. The pencil is still sharp.";
    }
    return "Exactly break-even. Suspiciously tidy. Respect.";
  })();

  function handleAddRow() {
    if (!selectedSheet) return;
    const newId = onAddEntry(selectedSheet.id);
    window.setTimeout(() => {
      const input = document.getElementById(
        `entry-desc-${newId}`,
      ) as HTMLInputElement | null;
      input?.focus();
    }, 40);
  }

  return (
    <section className="view ledger-view">
      <datalist id="ledger-categories">
        {CATEGORIES.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      <header className="view-head">
        <div className="view-head-copy">
          <div className="eyebrow">Ledger · no judgment, just numbers</div>
          <h1
            className={`view-title${selectedSheet ? ` accent-${accent(selectedSheet.color)}` : " accent-mint"}`}
          >
            {selectedSheet ? (
              <>
                <span className="title-emoji" aria-hidden="true">
                  {selectedSheet.emoji}
                </span>
                <span className="title-text">{selectedSheet.name}</span>
              </>
            ) : (
              <span className="title-text">Pennies &amp; paper.</span>
            )}
            <Squiggle className="title-squiggle" />
          </h1>
          <p className="view-sub">
            {selectedSheet
              ? "A no-judgment zone for what came in and what went out."
              : "A cozy spreadsheet for expenses and income — as many sheets as you need."}
          </p>
        </div>
        <div className="view-actions">
          {selectedSheet ? (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onOpenConversion(selectedSheet.id)}
                title="Convert money between two sheets"
              >
                <ArrowLeftRight size={16} /> Convert
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onEditSheet(selectedSheet)}
                title="Rename, restyle or change the currency for this sheet"
              >
                <Pencil size={16} /> Edit sheet
              </button>
              <button
                type="button"
                className="icon-btn btn-danger-icon"
                onClick={() => onDeleteSheet(selectedSheet)}
                aria-label={`Delete sheet "${selectedSheet.name}"`}
                title="Delete sheet"
              >
                <Trash2 size={17} />
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddRow}
              >
                <Plus size={18} strokeWidth={2.5} /> Add row
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onAddSheet}>
              <Plus size={18} strokeWidth={2.5} /> New sheet
            </button>
          )}
        </div>
      </header>

      {sheets.length > 0 ? (
        <div className="tab-rail" role="tablist" aria-label="Your sheets">
          {sheets.map((sheet) => {
            const count = entries.filter((entry) => entry.sheetId === sheet.id).length;
            const active = sheet.id === selectedSheet?.id;
            return (
              <button
                key={sheet.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`rail-pill accent-${accent(sheet.color)}${active ? " is-active" : ""}`}
                onClick={() => onSelectSheet(sheet.id)}
              >
                <span className="rail-emoji" aria-hidden="true">
                  {sheet.emoji}
                </span>
                <span className="rail-name">{sheet.name}</span>
                <span className="rail-currency">{sheet.currency}</span>
                <span className="rail-count">{count}</span>
              </button>
            );
          })}
          <button type="button" className="rail-pill rail-add" onClick={onAddSheet}>
            <Plus size={15} strokeWidth={2.5} /> New sheet
          </button>
        </div>
      ) : null}

      {selectedSheet ? (
        <>
          <div className="money-grid">
            <div className="money-card accent-mint">
              <div className="money-card-top">
                <span>Money in</span>
                <span className="money-icon" aria-hidden="true">
                  <ArrowDownLeft size={17} strokeWidth={2.6} />
                </span>
              </div>
              <div className="money-value">
                {formatMoney(income, currency, { decimals: "auto" })}
              </div>
              <div className="money-sub">
                {incomeEntries.length}{" "}
                {incomeEntries.length === 1 ? "income entry" : "income entries"}
              </div>
            </div>

            <div className="money-card accent-pink">
              <div className="money-card-top">
                <span>Money out</span>
                <span className="money-icon" aria-hidden="true">
                  <ArrowUpRight size={17} strokeWidth={2.6} />
                </span>
              </div>
              <div className="money-value">
                {formatMoney(expense, currency, { decimals: "auto" })}
              </div>
              <div className="money-sub">
                {expenseEntries.length}{" "}
                {expenseEntries.length === 1 ? "expense entry" : "expense entries"}
              </div>
            </div>

            <div className={`money-card ${net >= 0 ? "accent-yellow" : "accent-orange"}`}>
              <div className="money-card-top">
                <span>Left over</span>
                <span className="money-icon" aria-hidden="true">
                  <Sparkles size={17} strokeWidth={2.4} />
                </span>
              </div>
              <div className={`money-value${net < 0 ? " is-negative" : ""}`}>
                {formatMoney(net, currency, { decimals: "auto", signed: true })}
              </div>
              <div className="money-sub">
                {net >= 0 ? "In the green, keep doodling." : "A little red — no drama."}
              </div>
            </div>
          </div>

          <div className="ledger-layout">
            <div className="ledger-main-col">
              <section className="card sheet-card">
              {sheetEntries.length === 0 ? (
                <div className="empty-state sheet-empty">
                  <EmptySketch className="empty-sketch" />
                  <h3 className="empty-title">A fresh sheet! So tidy.</h3>
                  <p className="empty-copy">
                    Add your first row — income or expense, we don't pick
                    favourites. Click the type tag any time to flip it.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAddRow}
                  >
                    <Plus size={18} strokeWidth={2.5} /> Add first row
                  </button>
                </div>
              ) : (
                <div className="sheet-scroll">
                  <div className="sheet-table">
                    <div className="sheet-row sheet-head" aria-hidden="true">
                      <span className="cell-index">#</span>
                      <span>Date</span>
                      <span>Description</span>
                      <span>Category</span>
                      <span>Type</span>
                      <span className="cell-amount-head">Amount</span>
                      <span />
                    </div>

                    {sheetEntries.map((entry, index) => (
                      <div
                        key={entry.id}
                        className={`sheet-row sheet-entry-row is-${entry.kind}`}
                      >
                        <span className="cell-index">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <input
                          className="cell-input cell-date"
                          type="date"
                          value={entry.date}
                          onChange={(event) =>
                            onUpdateEntry(entry.id, { date: event.target.value })
                          }
                          onBlur={() => {
                            if (!entry.date) {
                              onUpdateEntry(entry.id, { date: todayKey() });
                            }
                          }}
                          aria-label={`Row ${index + 1} date`}
                        />

                        <input
                          id={`entry-desc-${entry.id}`}
                          className="cell-input cell-desc"
                          value={entry.description}
                          onChange={(event) =>
                            onUpdateEntry(entry.id, {
                              description: event.target.value,
                            })
                          }
                          placeholder="What was it for?"
                          aria-label={`Row ${index + 1} description`}
                          maxLength={120}
                        />

                        <input
                          className="cell-input cell-category"
                          list="ledger-categories"
                          value={entry.category}
                          onChange={(event) =>
                            onUpdateEntry(entry.id, {
                              category: event.target.value,
                            })
                          }
                          placeholder="Category"
                          aria-label={`Row ${index + 1} category`}
                          maxLength={40}
                        />

                        <button
                          type="button"
                          className={`cell-type is-${entry.kind}`}
                          onClick={() =>
                            onUpdateEntry(entry.id, {
                              kind:
                                entry.kind === "income" ? "expense" : "income",
                            })
                          }
                          title="Click to switch between income and expense"
                          aria-label={`Row ${index + 1} is ${entry.kind}. Click to switch.`}
                        >
                          {entry.kind === "income" ? (
                            <ArrowDownLeft size={14} strokeWidth={2.6} />
                          ) : (
                            <ArrowUpRight size={14} strokeWidth={2.6} />
                          )}
                          {entry.kind === "income" ? "Income" : "Expense"}
                        </button>

                        <div className="cell-amount-wrap">
                          <span className="cell-currency" aria-hidden="true">
                            {currencySymbol(currency)}
                          </span>
                          <AmountCell
                            value={entry.amount}
                            label={`Row ${index + 1} amount`}
                            onCommit={(amount) =>
                              onUpdateEntry(entry.id, { amount })
                            }
                          />
                        </div>

                        <button
                          type="button"
                          className="icon-btn sheet-row-delete"
                          onClick={() => onDeleteEntry(entry)}
                          title="Delete row"
                          aria-label={`Delete row ${index + 1}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="sheet-add-row"
                      onClick={handleAddRow}
                    >
                      <Plus size={16} strokeWidth={2.5} /> Add a row
                    </button>

                    <div className="sheet-foot">
                      <span className="foot-eq" aria-hidden="true">
                        =
                      </span>
                      <span className="foot-formula">
                        In {formatMoney(income, currency, { decimals: "auto" })} · Out{" "}
                        {formatMoney(expense, currency, { decimals: "auto" })}
                      </span>
                      <span className="flex-spacer" />
                      <span className="foot-net-label">Net</span>
                      <strong className={`foot-net${net < 0 ? " is-negative" : ""}`}>
                        {formatMoney(net, currency, { decimals: "auto", signed: true })}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {sheetConversions.length > 0 ? (
              <section className="card conversion-card">
                <div className="card-head">
                  <div>
                    <div className="eyebrow">Currency conversions</div>
                    <h2 className="card-title">Exchange rate log</h2>
                  </div>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => onOpenConversion(selectedSheet.id)}
                  >
                    <Plus size={14} /> New conversion
                  </button>
                </div>
                <div className="conversion-list">
                  {sheetConversions.map((conversion) => (
                    <div className="conversion-row" key={conversion.id}>
                      <div className="conversion-row-main">
                        <div className="conversion-route">
                          <span>
                            {formatMoney(
                              conversion.fromAmount,
                              conversion.fromCurrency,
                            )}
                          </span>
                          <ArrowLeftRight size={14} aria-hidden="true" />
                          <span>
                            {formatMoney(
                              conversion.toAmount,
                              conversion.toCurrency,
                            )}
                          </span>
                        </div>
                        <div className="conversion-meta">
                          <span>{conversion.note || "Transfer"}</span>
                          <span>{conversion.date}</span>
                          <span>
                            1 {conversion.fromCurrency} ={" "}
                            {formatRate(conversion.rate)} {conversion.toCurrency}
                          </span>
                          <span>Rate dated {conversion.rateDate}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-btn sheet-row-delete"
                        onClick={() => onDeleteConversion(conversion)}
                        title="Delete conversion and its two transfer rows"
                        aria-label={`Delete conversion ${conversion.fromCurrency} to ${conversion.toCurrency} on ${conversion.date}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
            </div>

            <aside className="card insights-card">
              <div className="card-head">
                <div>
                  <div className="eyebrow">Where it went</div>
                  <h2 className="card-title">Spending radar</h2>
                </div>
                <Sparkles className="insights-spark" size={20} aria-hidden="true" />
              </div>

              {categoryRows.length > 0 ? (
                <div className="cat-list">
                  {categoryRows.map((row, index) => (
                    <div className="cat-row" key={row.name}>
                      <div className="cat-top">
                        <span className="cat-name">{row.name}</span>
                        <span className="cat-amount">
                          {formatMoney(row.amount, currency, { decimals: "auto" })}
                        </span>
                      </div>
                      <div className="cat-bar">
                        <span
                          className={`cat-bar-fill accent-${RADAR_COLORS[index % RADAR_COLORS.length]}`}
                          style={{ width: `${Math.max(4, Math.round(row.percent))}%` }}
                        />
                      </div>
                      <span className="cat-pct">{Math.round(row.percent)}% of spending</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="insights-empty">
                  No spending logged on this sheet yet. Suspicious. Very suspicious.
                </p>
              )}

              <div className="insights-divider" />
              <div className="savings-note">
                <Sparkles size={16} aria-hidden="true" />
                <p>{insightText}</p>
              </div>
            </aside>
          </div>
        </>
      ) : (
        <section className="card empty-card">
          <EmptySketch className="empty-sketch empty-sketch-large" />
          <div className="empty-copy-wrap">
            <h2 className="empty-title">No sheets yet — let's do some math.</h2>
            <p className="empty-copy">
              Make a sheet for your monthly budget, one for a side hustle, one
              for the trip you're saving for. Each sheet is its own tidy little
              spreadsheet.
            </p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={onAddSheet}>
                <Plus size={18} strokeWidth={2.5} /> Make your first sheet
              </button>
            </div>
          </div>
        </section>
      )}
    </section>
  );
}
