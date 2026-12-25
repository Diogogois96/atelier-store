const priceFormatter = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export function formatPrice(amount: number) {
  return priceFormatter.format(amount);
}

const monthYearFormatter = new Intl.DateTimeFormat("en-IE", { month: "long", year: "numeric" });

/** "December 2026". */
export function formatMonthYear(date: Date) {
  return monthYearFormatter.format(date);
}
