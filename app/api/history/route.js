import { getHistory, isCurrencyCode } from "@/lib/wise";

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const source = params.get("source")?.toUpperCase();
  const target = params.get("target")?.toUpperCase();
  const range = params.get("range") ?? "7D";

  if (!isCurrencyCode(source) || !isCurrencyCode(target)) {
    return Response.json({ error: "Invalid currency pair" }, { status: 400 });
  }

  try {
    return Response.json({ points: await getHistory(source, target, range) });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 502 });
  }
}
