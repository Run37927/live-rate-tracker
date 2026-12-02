const LIVE_URL = "https://wise.com/rates/live";
const HISTORY_URL = "https://wise.com/rates/history+live";
const QUOTE_URL = "https://api.wise.com/v3/quotes";

const CODE = /^[A-Z]{3}$/;

const LIVE_TTL_MS = 30_000;
const HISTORY_TTL_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 500;

const cache = new Map();

function cached(key, ttl, load) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.promise;

  const promise = load();
  cache.delete(key);
  cache.set(key, { at: Date.now(), promise });
  promise.catch(() => {
    if (cache.get(key)?.promise === promise) cache.delete(key);
  });

  if (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
  return promise;
}

export function isCurrencyCode(code) {
  return typeof code === "string" && CODE.test(code);
}

async function fetchJson(url, init) {
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    ...init,
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.json();
}

async function fromLiveEndpoint(source, target) {
  const data = await fetchJson(`${LIVE_URL}?source=${source}&target=${target}`);
  if (typeof data?.value !== "number") throw new Error("Unexpected live payload");
  return { value: data.value, time: data.time, via: "live" };
}

async function fromQuoteEndpoint(source, target) {
  const data = await fetchJson(QUOTE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sourceCurrency: source, targetCurrency: target, sourceAmount: 1000 }),
  });
  if (typeof data?.rate !== "number") throw new Error("Unexpected quote payload");
  return { value: data.rate, time: Date.parse(data.rateTimestamp) || Date.now(), via: "quote" };
}

export function getLiveRate(source, target) {
  return cached(`live:${source}-${target}`, LIVE_TTL_MS, async () => {
    try {
      return await fromLiveEndpoint(source, target);
    } catch {
      return await fromQuoteEndpoint(source, target);
    }
  });
}

export const RANGES = {
  "24H": { length: 1, unit: "day", resolution: "hourly" },
  "7D": { length: 7, unit: "day", resolution: "hourly" },
  "30D": { length: 30, unit: "day", resolution: "daily" },
  "90D": { length: 3, unit: "month", resolution: "daily" },
};

export function getHistory(source, target, range) {
  const key = RANGES[range] ? range : "7D";
  const { length, unit, resolution } = RANGES[key];
  return cached(`history:${source}-${target}:${key}`, HISTORY_TTL_MS, async () => {
    const data = await fetchJson(
      `${HISTORY_URL}?source=${source}&target=${target}&length=${length}&resolution=${resolution}&unit=${unit}`
    );
    if (!Array.isArray(data)) throw new Error("Unexpected history payload");
    return data.map(({ value, time }) => ({ value, time }));
  });
}
