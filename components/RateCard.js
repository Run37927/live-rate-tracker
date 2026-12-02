"use client";

import { useState } from "react";
import LiveNumber from "./LiveNumber";
import Sparkline from "./Sparkline";
import { formatDelta, formatPercent, formatPointTime, formatRate } from "@/lib/format";
import { currencyFlag } from "@/lib/flags";
import styles from "./RateCard.module.css";

function extremesOf(points) {
  if (!points.length) return { high: null, low: null };
  let high = points[0];
  let low = points[0];
  for (const p of points) {
    if (p.value > high.value) high = p;
    if (p.value < low.value) low = p;
  }
  return { high, low };
}

function trendOf(delta) {
  if (delta == null || delta === 0) return "flat";
  return delta > 0 ? "up" : "down";
}

export default function RateCard({ source, target, rate, sessionOpen, points, range, goal, onGoalChange, onRemove }) {
  const [editingGoal, setEditingGoal] = useState(false);
  const value = rate?.value ?? null;
  const rangeOpen = points[0]?.value ?? null;
  const rangeDelta = value != null && rangeOpen != null ? value - rangeOpen : null;
  const sessionDelta = value != null && sessionOpen != null ? value - sessionOpen : null;
  const trend = trendOf(rangeDelta);
  const { high, low } = extremesOf(points);

  function saveGoal(e) {
    e.preventDefault();
    const raw = new FormData(e.currentTarget).get("goal").toString().replace(/,/g, "").trim();
    const parsed = Number(raw);
    onGoalChange(raw && Number.isFinite(parsed) && parsed > 0 ? parsed : null);
    setEditingGoal(false);
  }

  const goalGap = goal != null && value != null ? (goal - value) / value : null;

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <div className={styles.pair}>
          <span className={styles.currency}>
            <span className={styles.flag} aria-hidden="true">{currencyFlag(source)}</span>
            {source}
          </span>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className={styles.currency}>
            <span className={styles.flag} aria-hidden="true">{currencyFlag(target)}</span>
            {target}
          </span>
        </div>
        <button className={styles.remove} onClick={onRemove} aria-label={`Remove ${source} to ${target}`}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="m2 2 8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className={styles.value}>
        <LiveNumber value={value} />
      </div>

      <div className={styles.meta}>
        {rate?.error && value == null ? (
          <span className={styles.error}>Couldn’t load this pair</span>
        ) : (
          <>
            <span className={`${styles.change} ${styles[trend]}`}>
              {formatPercent(rangeOpen ? rangeDelta / rangeOpen : null)}
              <span className={styles.dim}>{range}</span>
            </span>
            <span className={styles.dim}>
              {formatDelta(sessionDelta, value)} since you opened
            </span>
          </>
        )}
      </div>

      <Sparkline points={points} target={goal} range={range} trend={trend} marks={high ? [high, low] : null} />

      <dl className={styles.extremes}>
        {[
          ["High", high],
          ["Low", low],
        ].map(([label, point]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span className={styles.extremeValue}>{point ? formatRate(point.value) : "—"}</span>
              {point && <span className={styles.dim}>{formatPointTime(point.time, range)}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <footer className={styles.footer}>
        <span className={styles.dim}>
          1 {target} = {value ? formatRate(1 / value) : "—"} {source}
        </span>

        {editingGoal ? (
          <form className={styles.goalForm} onSubmit={saveGoal}>
            <input
              name="goal"
              autoFocus
              inputMode="decimal"
              placeholder="Target rate"
              defaultValue={goal ?? ""}
              onBlur={(e) => e.currentTarget.form.requestSubmit()}
              onKeyDown={(e) => e.key === "Escape" && setEditingGoal(false)}
            />
          </form>
        ) : (
          <button className={styles.goal} onClick={() => setEditingGoal(true)}>
            {goal == null ? (
              "Set target"
            ) : (
              <>
                <span className={styles.dim}>Target</span> {formatRate(goal)}
                <span className={goalGap <= 0 ? styles.reached : styles.pending}>
                  {goalGap == null ? "" : goalGap <= 0 ? "Reached" : `${formatPercent(goalGap).slice(1)} to go`}
                </span>
              </>
            )}
          </button>
        )}
      </footer>
    </article>
  );
}
