const LIVE_URL = "https://wise.com/rates/live";
const HISTORY_URL = "https://wise.com/rates/history+live";
const QUOTE_URL = "https://api.wise.com/v3/quotes";

const CODE = /^[A-Z]{3}$/;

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

export async function getLiveRate(source, target) {
  try {
    return await fromLiveEndpoint(source, target);
  } catch {
    return await fromQuoteEndpoint(source, target);
  }
}

export const RANGES = {
  "24H": { length: 1, unit: "day", resolution: "hourly" },
  "7D": { length: 7, unit: "day", resolution: "hourly" },
  "30D": { length: 30, unit: "day", resolution: "daily" },
  "90D": { length: 3, unit: "month", resolution: "daily" },
};

export async function getHistory(source, target, range) {
  const { length, unit, resolution } = RANGES[range] ?? RANGES["7D"];
  const data = await fetchJson(
    `${HISTORY_URL}?source=${source}&target=${target}&length=${length}&resolution=${resolution}&unit=${unit}`
  );
  if (!Array.isArray(data)) throw new Error("Unexpected history payload");
  return data.map(({ value, time }) => ({ value, time }));
}
