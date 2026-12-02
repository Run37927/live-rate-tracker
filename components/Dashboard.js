"use client";

import { useCallback, useEffect, useState } from "react";
import RateCard from "./RateCard";
import AddPair from "./AddPair";
import { formatAgo, formatRate } from "@/lib/format";
import styles from "./Dashboard.module.css";

const POLL_MS = 60_000;
const HISTORY_MS = 10 * 60_000;
const MAX_TICKS = 2000;
const RANGES = ["24H", "7D", "30D", "90D"];
const DEFAULT_PAIRS = ["CAD-VND", "CAD-IDR"];
const DEFAULT_GOALS = { "CAD-VND": 19000, "CAD-IDR": 13000 };

function usePersistentState(key, initial) {
  const [value, setValue] = useState(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, [key]);

  useEffect(() => {
    if (loaded) localStorage.setItem(key, JSON.stringify(value));
  }, [key, value, loaded]);

  return [value, setValue, loaded];
}

export default function Dashboard() {
  const [pairs, setPairs, pairsLoaded] = usePersistentState("rates:pairs", DEFAULT_PAIRS);
  const [goals, setGoals] = usePersistentState("rates:goals", DEFAULT_GOALS);
  const [range, setRange] = usePersistentState("rates:range", "7D");

  const [rates, setRates] = useState({});
  const [ticks, setTicks] = useState({});
  const [sessionOpen, setSessionOpen] = useState({});
  const [history, setHistory] = useState({});
  const [lastFetch, setLastFetch] = useState(null);
  const [status, setStatus] = useState("connecting");
  const [now, setNow] = useState(null);

  const poll = useCallback(async () => {
    if (!pairs.length) return;
    try {
      const res = await fetch(`/api/rates?pairs=${pairs.join(",")}`, { cache: "no-store" });
      const { rates: list, fetchedAt } = await res.json();
      const ok = list.filter((r) => !r.error);

      setRates((prev) => {
        const next = { ...prev };
        for (const r of list) next[r.id] = r.error ? { ...prev[r.id], error: r.error } : r;
        return next;
      });
      setTicks((prev) => {
        const next = { ...prev };
        for (const r of ok) {
          const arr = prev[r.id] ?? [];
          if (!arr.length || r.time > arr.at(-1).time) {
            next[r.id] = [...arr, { value: r.value, time: r.time }].slice(-MAX_TICKS);
          }
        }
        return next;
      });
      setSessionOpen((prev) => {
        const next = { ...prev };
        for (const r of ok) next[r.id] ??= r.value;
        return next;
      });
      setLastFetch(fetchedAt);
      setStatus(ok.length ? "live" : "error");
    } catch {
      setStatus("error");
    }
  }, [pairs]);

  useEffect(() => {
    if (!pairsLoaded) return;
    poll();
    let timer = setInterval(poll, POLL_MS);
    const onVisibility = () => {
      clearInterval(timer);
      if (document.visibilityState === "visible") {
        poll();
        timer = setInterval(poll, POLL_MS);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [poll, pairsLoaded]);

  useEffect(() => {
    if (!pairsLoaded) return;
    let cancelled = false;
    const load = () =>
      pairs.forEach(async (id) => {
        const [source, target] = id.split("-");
        try {
          const res = await fetch(`/api/history?source=${source}&target=${target}&range=${range}`);
          const data = await res.json();
          if (!cancelled && data.points) setHistory((prev) => ({ ...prev, [`${id}:${range}`]: data.points }));
        } catch {}
      });
    load();
    const timer = setInterval(load, HISTORY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pairs, range, pairsLoaded]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const first = pairs[0] && rates[pairs[0]];
    document.title = first?.value ? `${formatRate(first.value)} · ${first.source}/${first.target}` : "Live rates";
  }, [pairs, rates]);

  function chartPoints(id) {
    const base = history[`${id}:${range}`] ?? [];
    const live = ticks[id] ?? [];
    if (!base.length) return [];
    const cutoff = live[0]?.time ?? Infinity;
    return [...base.filter((p) => p.time < cutoff), ...live];
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Live rates</h1>
          <p className={styles.subtitle}>Mid-market rates from Wise</p>
        </div>

        <div className={styles.controls}>
          <span className={`${styles.status} ${styles[status]}`}>
            <span className={styles.statusDot} />
            {status === "live" && lastFetch ? `Updated ${formatAgo((now ?? lastFetch) - lastFetch)}` : status === "error" ? "Reconnecting…" : "Connecting…"}
          </span>
          <div className={styles.segmented} role="tablist" aria-label="Chart range">
            {RANGES.map((r) => (
              <button key={r} role="tab" aria-selected={r === range} className={r === range ? styles.active : ""} onClick={() => setRange(r)}>
                {r}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className={styles.grid}>
        {pairs.map((id) => {
          const [source, target] = id.split("-");
          return (
            <RateCard
              key={id}
              source={source}
              target={target}
              rate={rates[id]}
              sessionOpen={sessionOpen[id]}
              points={chartPoints(id)}
              range={range}
              goal={goals[id] ?? null}
              onGoalChange={(goal) =>
                setGoals((prev) => {
                  const next = { ...prev };
                  if (goal == null) delete next[id];
                  else next[id] = goal;
                  return next;
                })
              }
              onRemove={() => setPairs((prev) => prev.filter((p) => p !== id))}
            />
          );
        })}
        <AddPair existing={pairs} onAdd={(id) => setPairs((prev) => [...prev, id])} />
      </section>

      <footer className={styles.footer}>
        Refreshes every {POLL_MS / 1000}s · Source: wise.com/rates/live, with the Wise quotes API as fallback
      </footer>
    </main>
  );
}
