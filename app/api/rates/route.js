import { getLiveRate, isCurrencyCode } from "@/lib/wise";

export async function GET(request) {
  const pairs = (new URL(request.url).searchParams.get("pairs") ?? "")
    .split(",")
    .map((p) => p.trim().toUpperCase().split("-"))
    .filter(([s, t]) => isCurrencyCode(s) && isCurrencyCode(t))
    .slice(0, 12);

  const results = await Promise.all(
    pairs.map(async ([source, target]) => {
      const id = `${source}-${target}`;
      try {
        return { id, source, target, ...(await getLiveRate(source, target)) };
      } catch (err) {
        return { id, source, target, error: err.message };
      }
    })
  );

  return Response.json({ rates: results, fetchedAt: Date.now() });
}
