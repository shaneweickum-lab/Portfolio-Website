// The Pattern Library: reusable ways of asking an AI for what you need. All wording is original and
// deliberately free of product names, so it stays true as tools change. The Prompt Lab can start from any of these.

export interface Pattern {
  slug: string;
  name: string;
  group: "Clarity" | "Reasoning" | "Writing" | "Building" | "Checking";
  summary: string;
  whenToUse: string;
  how: string;
  /** Pre-fills for the Prompt Lab builder. */
  starter: { role: string; task: string; context: string; format: string; constraints: string };
  watchFor: string;
}

export const PATTERN_GROUPS: Pattern["group"][] = ["Clarity", "Reasoning", "Writing", "Building", "Checking"];

export const PATTERNS: Pattern[] = [
  {
    slug: "role-and-task", name: "Role and task", group: "Clarity",
    summary: "Say who the AI should act as and exactly what you want done.",
    whenToUse: "Almost always. It is the simplest upgrade to a vague request.",
    how: "Open with a role that fits the job, then one clear task. Name the audience and the outcome you want.",
    starter: { role: "You are a patient teacher who explains things to complete beginners.", task: "Explain [topic] so someone new to it could use it today.", context: "The reader has never studied this and is a little nervous about it.", format: "Short paragraphs, one example, then a three-line recap.", constraints: "No jargon without a plain-English definition." },
    watchFor: "A role is a tone-setter, not a guarantee of expertise. Still check the facts.",
  },
  {
    slug: "show-an-example", name: "Show an example", group: "Clarity",
    summary: "Give one or two samples of what good looks like.",
    whenToUse: "When you can picture the result but struggle to describe it.",
    how: "Paste a short sample of the style, length or layout you want, and say what to copy from it and what to change.",
    starter: { role: "You are an editor who matches a house style.", task: "Write [new item] in the same style as the example below.", context: "Example:\n[paste one good example here]", format: "Same length and structure as the example.", constraints: "Copy the voice, not the content." },
    watchFor: "The AI copies patterns closely, so choose an example you would be happy to see repeated.",
  },
  {
    slug: "step-by-step", name: "Step by step", group: "Reasoning",
    summary: "Ask for the working before the answer.",
    whenToUse: "Maths, planning, comparisons and anything with several parts.",
    how: "Ask it to lay out the steps or considerations first, then give a conclusion you can check against them.",
    starter: { role: "You are a careful analyst.", task: "Work through [problem] step by step, then give a final answer.", context: "Here is what I know: [facts].", format: "Numbered steps, then a one-line answer labelled 'Answer'.", constraints: "State any assumption you make." },
    watchFor: "Neat-looking steps can still hide a wrong turn. Check the one that matters most.",
  },
  {
    slug: "options-and-tradeoffs", name: "Options and trade-offs", group: "Reasoning",
    summary: "Compare several choices instead of accepting the first idea.",
    whenToUse: "Decisions: tools, plans, wording, designs.",
    how: "Ask for three to five options, the upside and cost of each, and a recommendation that depends on your situation.",
    starter: { role: "You are a thoughtful advisor.", task: "Give me options for [decision] and the trade-offs of each.", context: "What matters most to me: [priorities]. My limits: [budget, time, skills].", format: "A table: option, good for, cost, risk. Then a short recommendation.", constraints: "Say when the answer would change." },
    watchFor: "Ask it to argue against its own recommendation once. That is where the gaps show.",
  },
  {
    slug: "rewrite-for-audience", name: "Rewrite for an audience", group: "Writing",
    summary: "Turn something you have into something a specific reader can use.",
    whenToUse: "Emails, summaries, explanations, anything that has to land with someone.",
    how: "Paste your text, name the reader, and say what they should feel or do afterwards.",
    starter: { role: "You are a clear, warm writer.", task: "Rewrite the text below for [audience].", context: "Text:\n[paste here]\nThe reader should [understand / decide / feel] afterwards.", format: "Same length or shorter.", constraints: "Keep every fact; change only wording and order." },
    watchFor: "Read the result aloud. If it does not sound like you, say what to change and run it again.",
  },
  {
    slug: "outline-first", name: "Outline first", group: "Writing",
    summary: "Agree the shape before any long writing is produced.",
    whenToUse: "Articles, lessons, reports and anything longer than a page.",
    how: "Ask for an outline only, edit it, then ask for each section in turn.",
    starter: { role: "You are an experienced writer and structural editor.", task: "Give me an outline for [piece] and nothing else yet.", context: "Reader: [who]. Purpose: [why]. Length: [how long].", format: "Headings with one line on what each section does.", constraints: "Wait for my edits before writing any section." },
    watchFor: "Cheap to fix at outline stage, costly later. Spend your attention here.",
  },
  {
    slug: "think-in-pieces", name: "Think in pieces", group: "Building",
    summary: "Break a big build into small steps you can test one by one.",
    whenToUse: "Code, automations, spreadsheets and any multi-part project.",
    how: "Describe the goal, ask for a plan of small steps, then do one step at a time and test it before moving on.",
    starter: { role: "You are a careful senior engineer who works in small safe steps.", task: "Help me build [thing]. First give a plan of small steps; do not write code yet.", context: "What I have: [tools, files]. What done looks like: [result].", format: "A numbered plan; each step says how I can check it worked.", constraints: "One step per reply. Ask before changing anything I already have." },
    watchFor: "Never paste secrets such as passwords or keys into any AI tool.",
  },
  {
    slug: "explain-this-error", name: "Explain this error", group: "Building",
    summary: "Turn a confusing error message into a cause and a fix.",
    whenToUse: "When something breaks and the message means nothing to you.",
    how: "Share the exact message, what you were doing, and what you already tried. Ask for the likely cause first, then the fix.",
    starter: { role: "You are a patient debugging partner.", task: "Explain what this error means and how to fix it.", context: "Error text:\n[paste exactly]\nWhat I was doing: [steps]\nWhat I tried: [list]", format: "Likely cause in plain English, then numbered fix steps, then how to confirm it is fixed.", constraints: "Remove any private details from the text before sharing it." },
    watchFor: "Several causes can look alike. If the first fix fails, tell it what happened and continue.",
  },
  {
    slug: "check-your-work", name: "Check your work", group: "Checking",
    summary: "Ask the AI to review its own answer for mistakes.",
    whenToUse: "After any answer you plan to rely on.",
    how: "In a follow-up, ask it to list what could be wrong, what it assumed, and what you should verify elsewhere.",
    starter: { role: "You are a sceptical reviewer.", task: "Review the answer above. List anything that may be wrong, any assumptions, and what I should verify elsewhere.", context: "I will rely on this for: [purpose].", format: "Three short lists: possible errors, assumptions, things to verify.", constraints: "Do not rewrite it; only critique." },
    watchFor: "An AI can be confidently wrong about its own mistakes. Treat this as a prompt for your own checking.",
  },
  {
    slug: "ask-me-questions", name: "Ask me questions", group: "Checking",
    summary: "Let the AI interview you before it answers.",
    whenToUse: "When your request is fuzzy or you are not sure what you need.",
    how: "Tell it to ask you up to five questions first, one at a time, and to answer only once it has enough.",
    starter: { role: "You are a thoughtful consultant.", task: "Help me with [goal]. Before you answer, ask me the questions you need, one at a time.", context: "What I know so far: [notes].", format: "One question per message. When ready, say 'Ready' and give the answer.", constraints: "Ask no more than five questions." },
    watchFor: "If it never stops asking, tell it to proceed with sensible assumptions and list them.",
  },
];

export const getPattern = (slug: string) => PATTERNS.find((p) => p.slug === slug) ?? null;

/** Joins the builder's parts into one prompt, skipping any that are empty. */
export function assemblePrompt(p: { role?: string | null; task?: string | null; context?: string | null; format?: string | null; constraints?: string | null }): string {
  const part = (label: string, v?: string | null) => (v && v.trim() ? `${label}\n${v.trim()}` : "");
  return [part("Role", p.role), part("Task", p.task), part("Context", p.context), part("Format", p.format), part("Rules", p.constraints)].filter(Boolean).join("\n\n");
}
