"use client";

import { useState } from "react";
import styles from "./AddPair.module.css";

const COMMON = ["CAD", "USD", "EUR", "GBP", "AUD", "JPY", "SGD", "VND", "IDR", "THB", "PHP", "MYR", "KRW", "INR", "CNY", "HKD", "MXN", "CHF"];

export default function AddPair({ existing, onAdd }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const source = data.get("source").toString().trim().toUpperCase();
    const target = data.get("target").toString().trim().toUpperCase();
    const id = `${source}-${target}`;

    if (!/^[A-Z]{3}$/.test(source) || !/^[A-Z]{3}$/.test(target)) return setError("Use 3-letter codes");
    if (source === target) return setError("Pick two different currencies");
    if (existing.includes(id)) return setError("Already tracking that");

    onAdd(id);
    setError("");
    setOpen(false);
  }

  if (!open) {
    return (
      <button className={styles.trigger} onClick={() => setOpen(true)}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Add pair
      </button>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <datalist id="currencies">
        {COMMON.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className={styles.fields}>
        <input name="source" list="currencies" placeholder="CAD" maxLength={3} autoFocus autoComplete="off" />
        <span className={styles.arrow}>→</span>
        <input name="target" list="currencies" placeholder="USD" maxLength={3} autoComplete="off" />
      </div>
      <p className={styles.error}>{error}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.ghost} onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="submit" className={styles.primary}>
          Track
        </button>
      </div>
    </form>
  );
}
