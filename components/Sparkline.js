"use client";

import { useId, useState } from "react";
import { formatPointTime, formatRate } from "@/lib/format";
import styles from "./Sparkline.module.css";

const W = 100;
const H = 40;

export default function Sparkline({ points, target, range, trend, marks }) {
  const [hover, setHover] = useState(null);
  const gradientId = useId();

  if (points.length < 2) {
    return <div className={`${styles.chart} ${styles.loading}`} />;
  }

  const t0 = points[0].time;
  const t1 = points.at(-1).time;
  const values = points.map((p) => p.value);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const span = hi - lo || hi * 0.001;
  const hasTarget = target != null;
  const targetInView = hasTarget && target > lo - span && target < hi + span;
  if (targetInView) {
    lo = Math.min(lo, target);
    hi = Math.max(hi, target);
  }
  const pad = (hi - lo || span) * 0.12;
  lo -= pad;
  hi += pad;

  const x = (t) => ((t - t0) / (t1 - t0 || 1)) * W;
  const y = (v) => H - ((v - lo) / (hi - lo)) * H;

  const targetEdge = !hasTarget || targetInView ? null : target > hi ? "above" : "below";
  const targetY = targetEdge === "above" ? 0 : targetEdge === "below" ? H : hasTarget ? y(target) : null;
  const targetText = `Target ${formatRate(target)}${targetEdge === "above" ? " ↑" : targetEdge === "below" ? " ↓" : ""}`;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.time).toFixed(3)},${y(p.value).toFixed(3)}`).join("");
  const area = `${line}L${W},${H}L0,${H}Z`;
  const last = points.at(-1);

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const t = t0 + ((e.clientX - rect.left) / rect.width) * (t1 - t0);
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(points[i].time - t) < Math.abs(points[best].time - t)) best = i;
    }
    setHover(best);
  }

  const hovered = hover != null ? points[hover] : null;
  const pct = (p) => ({ left: `${(x(p.time) / W) * 100}%`, top: `${(y(p.value) / H) * 100}%` });

  return (
    <div className={`${styles.chart} ${styles[trend]}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={styles.svg}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {hasTarget && (
          <line x1="0" x2={W} y1={targetY} y2={targetY} className={styles.target} vectorEffect="non-scaling-stroke" />
        )}
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} className={styles.line} vectorEffect="non-scaling-stroke" />
      </svg>

      {hasTarget && (
        <span
          className={`${styles.targetLabel} ${targetEdge === "above" ? styles.labelBelow : ""}`}
          style={{ top: `${(targetY / H) * 100}%` }}
        >
          {targetText}
        </span>
      )}

      {marks?.map((m, i) => (
        <span key={i} className={styles.mark} style={pct(m)} />
      ))}

      {hovered ? (
        <>
          <span className={styles.crosshair} style={{ left: pct(hovered).left }} />
          <span className={styles.dot} style={pct(hovered)} />
          <span
            className={styles.tooltip}
            style={{ left: pct(hovered).left, transform: `translate(-${(x(hovered.time) / W) * 100}%, -100%)` }}
          >
            <strong>{formatRate(hovered.value)}</strong>
            <span>{formatPointTime(hovered.time, range)}</span>
          </span>
        </>
      ) : (
        <span className={`${styles.dot} ${styles.pulse}`} style={pct(last)} />
      )}
    </div>
  );
}
