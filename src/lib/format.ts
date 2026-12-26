const wholeEuros = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const withCents = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "€2,400" for whole euros, "€19.99" otherwise: cents are never rounded away. */
export function formatCents(cents: number) {
  const value = Math.round(cents);
  return (value % 100 === 0 ? wholeEuros : withCents).format(value / 100);
}

/** Same as formatCents, for an amount in euros (`Product.price`). */
export function formatPrice(amount: number) {
  return formatCents(amount * 100);
}

const monthYearFormatter = new Intl.DateTimeFormat("en-IE", { month: "long", year: "numeric" });

/** "December 2026". */
export function formatMonthYear(date: Date) {
  return monthYearFormatter.format(date);
}
