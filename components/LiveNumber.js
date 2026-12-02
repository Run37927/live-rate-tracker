"use client";

import { useState } from "react";
import { formatRate } from "@/lib/format";
import styles from "./LiveNumber.module.css";

export default function LiveNumber({ value }) {
  const [prev, setPrev] = useState(value);
  const [change, setChange] = useState(null);

  if (value !== prev) {
    setPrev(value);
    if (prev != null && value != null) {
      setChange({ from: formatRate(prev), dir: value > prev ? "up" : "down", key: (change?.key ?? 0) + 1 });
    }
  }

  const text = formatRate(value);
  let split = text.length;
  if (change) {
    split = 0;
    while (split < text.length && text[split] === change.from[split]) split++;
  }

  return (
    <span className={styles.number}>
      {text.slice(0, split)}
      {split < text.length && (
        <span key={change.key} className={`${styles.changed} ${styles[change.dir]}`}>
          {text.slice(split)}
        </span>
      )}
    </span>
  );
}
