// value = n × 10^e. Денежные и другие конечные десятичные дроби хранятся точно.
function parseNumber(raw) {
  const clean = raw.trim().replace(",", ".");
  if (clean.length > 640) throw new Error("Слишком длинная запись числа.");
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(clean);
  if (!m || !(m[2] || m[3]))
    throw new Error(
      "Введите число в каждое поле. Дробную часть можно отделить запятой или точкой.",
    );
  const exponent = Number(m[4] || 0);
  if (!Number.isFinite(Number(clean)) || Math.abs(exponent) > 308)
    throw new Error(
      "Число слишком велико или показатель степени выходит за диапазон.",
    );
  const fraction = m[3] || "";
  return {
    n: BigInt((m[1] === "-" ? "-" : "") + m[2] + fraction),
    e: exponent - fraction.length,
  };
}
const power10 = (n) => 10n ** BigInt(n);
function sum(a, b) {
  const e = Math.min(a.e, b.e);
  return { n: a.n * power10(a.e - e) + b.n * power10(b.e - e), e };
}
function difference(a, b) {
  return sum(a, { n: -b.n, e: b.e });
}
function product(a, b) {
  return { n: a.n * b.n, e: a.e + b.e };
}
function quotient(a, b, places) {
  if (b.n === 0n) throw new Error("Деление на ноль невозможно.");
  const exp = a.e - b.e + places,
    absolute = (n) => (n < 0n ? -n : n);
  const numerator = absolute(a.n) * power10(Math.max(0, exp)),
    denominator = absolute(b.n) * power10(Math.max(0, -exp));
  const remainder = numerator % denominator,
    rounded =
      numerator / denominator + (remainder * 2n >= denominator ? 1n : 0n);
  return {
    n: a.n < 0n !== b.n < 0n ? -rounded : rounded,
    e: -places,
    rounded: remainder !== 0n,
  };
}
const operations = { sum, difference, product, quotient };
function decimalText({ n, e }) {
  if (n === 0n) return "0";
  const digits = (n < 0n ? -n : n).toString(),
    start = digits.length + e;
  let text;
  if (e >= 0) text = digits + "0".repeat(e);
  else if (start > 0) text = digits.slice(0, start) + "," + digits.slice(start);
  else text = "0," + "0".repeat(-start) + digits;
  if (text.includes(",")) text = text.replace(/0+$/, "").replace(/,$/, "");
  if (!Number.isFinite(Number(text.replace(",", "."))))
    throw new Error("Результат вне числового диапазона.");
  return (n < 0n ? "-" : "") + text;
}
function evaluateDecimal(a, b, operation, places = 12) {
  if (![2, 6, 12].includes(places))
    throw new Error("Укажите поддерживаемую точность.");
  const result = operations[operation](parseNumber(a), parseNumber(b), places);
  return { value: decimalText(result), rounded: Boolean(result.rounded) };
}
