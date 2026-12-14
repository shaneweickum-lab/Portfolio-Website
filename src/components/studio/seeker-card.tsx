import { SCENARIO_BY_ID } from "@/data/seeker-scenarios";

/** What a reader would notice as a seeker sits down: how they look, what they wear, how they carry themselves. */
export function SeekerCard({ scenarioId, question, className = "" }: { scenarioId: number | null | undefined; question?: string; className?: string }) {
  const s = scenarioId ? SCENARIO_BY_ID[scenarioId] : undefined;
  if (!s) return null;
  return (
    <div className={`arcane-card static p-4 text-left sm:p-5 ${className}`}>
      <p className="eyebrow mb-2">✦ {s.name} sits down across from you</p>
      {question ? <p className="mb-3 font-display text-lg text-foreground">&ldquo;{question}&rdquo;</p> : null}
      <dl className="space-y-2 text-sm">
        <div><dt className="label !mb-0">What you see</dt><dd className="text-muted">{s.look}</dd></div>
        <div><dt className="label !mb-0">What they are wearing</dt><dd className="text-muted">{s.wearing}</dd></div>
        <div><dt className="label !mb-0">How they carry themselves</dt><dd className="text-muted">{s.demeanor}</dd></div>
      </dl>
    </div>
  );
}
