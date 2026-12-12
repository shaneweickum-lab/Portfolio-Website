/** Shared field validation for admin testimonial create/edit. */
export function validateTestimonial(b: Record<string, unknown>, creating: boolean): { fields: Record<string, unknown> } | { error: string } {
  const fields: Record<string, unknown> = {};
  if (creating || b.name !== undefined) {
    const n = typeof b.name === "string" ? b.name.trim() : "";
    if (!n || n.length > 80) return { error: "Enter a name (up to 80 characters)" };
    fields.name = n;
  }
  if (b.detail !== undefined) {
    if (b.detail !== null && (typeof b.detail !== "string" || b.detail.length > 80)) return { error: "Detail is too long" };
    fields.detail = (b.detail as string | null)?.trim() || null;
  }
  if (creating || b.quote !== undefined) {
    const q = typeof b.quote === "string" ? b.quote.trim() : "";
    if (q.length < 10 || q.length > 1200) return { error: "The testimonial must be 10 to 1,200 characters" };
    fields.quote = q;
  }
  if (b.rating !== undefined) {
    const r = b.rating === null || b.rating === "" ? null : Number(b.rating);
    if (r !== null && !(Number.isInteger(r) && r >= 1 && r <= 5)) return { error: "Rating must be 1 to 5" };
    fields.rating = r;
  }
  if (b.featured !== undefined) fields.featured = b.featured === true;
  return { fields };
}
