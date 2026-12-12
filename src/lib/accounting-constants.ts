// Pure constants, safe to import from client components.
export type EntryKind = "income" | "expense" | "refund" | "tax";
export type Frequency = "weekly" | "monthly" | "quarterly" | "yearly";

export const EXPENSE_CATEGORIES = [
  "Software & subscriptions", "Website & hosting", "Supplies (cards, candles, crystals)", "Advertising & marketing",
  "Payment processing fees", "Education & training", "Professional services", "Contract labor", "Equipment",
  "Travel & mileage", "Meals (business)", "Home office", "Phone & internet", "Insurance", "Licenses & fees",
  "Bank fees", "Other expense",
];
export const INCOME_CATEGORIES = ["Tips & donations", "Product sales", "Workshops & events", "Other income"];
export const REFUND_CATEGORIES = ["Session refund", "Course refund", "Other refund"];
export const TAX_CATEGORIES = ["Federal estimated tax", "State estimated tax", "Other tax payment"];
export const PAYMENT_METHODS = ["Cash App", "Card", "Bank transfer", "Cash", "PayPal", "Other"];
export const FREQUENCIES: [Frequency, string][] = [["weekly", "Weekly"], ["monthly", "Monthly"], ["quarterly", "Every 3 months"], ["yearly", "Yearly"]];

export const KIND_LABEL: Record<EntryKind, string> = { income: "Income", expense: "Expense", refund: "Refund", tax: "Tax payment" };

export const categoriesFor = (kind: EntryKind) =>
  kind === "expense" ? EXPENSE_CATEGORIES : kind === "refund" ? REFUND_CATEGORIES : kind === "tax" ? TAX_CATEGORIES : INCOME_CATEGORIES;

/** IRS Schedule C (Form 1040) line for each expense category. A guide for the tax preparer, not advice. */
export const SCHEDULE_C: Record<string, string> = {
  "Advertising & marketing": "Line 8 · Advertising",
  "Travel & mileage": "Line 24a · Travel",
  "Contract labor": "Line 11 · Contract labor",
  "Equipment": "Line 13 · Depreciation / Section 179",
  "Insurance": "Line 15 · Insurance (other than health)",
  "Professional services": "Line 17 · Legal and professional services",
  "Software & subscriptions": "Line 18 · Office expense",
  "Supplies (cards, candles, crystals)": "Line 22 · Supplies",
  "Licenses & fees": "Line 23 · Taxes and licenses",
  "Meals (business)": "Line 24b · Deductible meals",
  "Phone & internet": "Line 25 · Utilities",
  "Home office": "Line 30 · Business use of home",
  "Website & hosting": "Line 27a · Other expenses",
  "Payment processing fees": "Line 27a · Other expenses",
  "Education & training": "Line 27a · Other expenses",
  "Bank fees": "Line 27a · Other expenses",
  "Other expense": "Line 27a · Other expenses",
};
