// Pure constants, safe to import from client components.
export type EntryKind = "income" | "expense" | "refund";

export const EXPENSE_CATEGORIES = [
  "Software & subscriptions", "Website & hosting", "Supplies (cards, candles, crystals)", "Advertising & marketing",
  "Payment processing fees", "Education & training", "Professional services", "Equipment", "Travel & mileage",
  "Home office", "Insurance", "Licenses & fees", "Other expense",
];
export const INCOME_CATEGORIES = ["Tips & donations", "Product sales", "Workshops & events", "Other income"];
export const REFUND_CATEGORIES = ["Session refund", "Course refund", "Other refund"];
export const PAYMENT_METHODS = ["Cash App", "Card", "Bank transfer", "Cash", "PayPal", "Other"];

export const categoriesFor = (kind: EntryKind) =>
  kind === "expense" ? EXPENSE_CATEGORIES : kind === "refund" ? REFUND_CATEGORIES : INCOME_CATEGORIES;
