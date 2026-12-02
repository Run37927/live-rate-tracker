const large = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const precise = new Intl.NumberFormat("en-US", { minimumSignificantDigits: 6, maximumSignificantDigits: 6 });

export function formatRate(value) {
  if (value == null || Number.isNaN(value)) return "—";
  return value >= 100000 ? large.format(value) : precise.format(value);
}

export function formatPercent(fraction) {
  if (fraction == null || !Number.isFinite(fraction)) return "—";
  const pct = fraction * 100;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sign}${Math.abs(pct).toFixed(2)}%`;
}

export function formatDelta(delta, reference) {
  if (delta == null || !Number.isFinite(delta)) return "—";
  const decimals = Math.max(1, 5 - Math.floor(Math.log10(reference)));
  const rounded = Number(Math.abs(delta).toFixed(decimals));
  if (rounded === 0) return "No change";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${rounded.toLocaleString("en-US", { maximumFractionDigits: decimals })}`;
}

export function formatPointTime(time, range) {
  const opts =
    range === "24H"
      ? { hour: "numeric", minute: "2-digit" }
      : range === "7D"
        ? { weekday: "short", hour: "numeric", minute: "2-digit" }
        : { month: "short", day: "numeric" };
  return new Date(time).toLocaleString("en-US", opts);
}

export function formatAgo(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return `${m}m ago`;
}
