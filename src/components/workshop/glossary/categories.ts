// Display metadata for glossary categories. Kept separate from the seed data (src/data/glossary.ts)
// so client components don't have to bundle every definition. Keep the keys in sync with that file.
export const GLOSSARY_CATEGORY_LIST: { key: string; label: string; blurb: string }[] = [
  { key: "fundamentals", label: "Fundamentals", blurb: "The core ideas everything else builds on." },
  { key: "models", label: "Models", blurb: "What language and image models are made of." },
  { key: "training", label: "Training & evaluation", blurb: "How models learn and how we check them." },
  { key: "using-ai", label: "Using AI", blurb: "Talking to models and getting good results." },
  { key: "building", label: "Building with AI", blurb: "Terms you meet when making AI-powered things." },
  { key: "safety", label: "Safety & society", blurb: "Risks, fairness, privacy and responsible use." },
  { key: "tools", label: "Tools & hardware", blurb: "The everyday kit behind the scenes." },
];

const LABELS = new Map(GLOSSARY_CATEGORY_LIST.map((c) => [c.key, c.label]));

export function glossaryCategoryLabel(key: string | null | undefined): string {
  if (!key) return "Glossary";
  return LABELS.get(key) ?? key.charAt(0).toUpperCase() + key.slice(1);
}
