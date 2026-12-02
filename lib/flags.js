const REGIONAL_INDICATOR_A = 0x1f1e6;

export function currencyFlag(code) {
  if (!/^[A-Z]{3}$/.test(code ?? "") || code.startsWith("X")) return "";
  return String.fromCodePoint(...[...code.slice(0, 2)].map((c) => REGIONAL_INDICATOR_A + c.charCodeAt(0) - 65));
}
