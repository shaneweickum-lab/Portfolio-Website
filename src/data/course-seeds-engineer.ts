/**
 * Course 10 of the Proving Ground curriculum: Thinking Like an Engineer With Your LLM. DRAFT for the author to edit.
 * Lesson N pairs with guided challenge N; the last is the capstone. Seeded unpublished by scripts/seed-engineer.mjs.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const ENGINEER_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Thinking Like an Engineer With Your LLM",
  slug: "engineers-judgement",
  description:
    "Ten lessons on the habits that make an assistant useful and safe: start from the problem, write a measurable spec, compare alternatives, attack your own plan, test before you trust, name what you do not know, review like a peer, record the decision and own it. It ends with a capstone mission.",
  level: "advanced",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Your target is to clear at least 8 of 10 maps with **Stress ×10**.`;

export const ENGINEER_LESSONS: LessonSeed[] = [
  {
    title: "Start from the problem", slug: "start-from-the-problem", duration_minutes: 12,
    description: "Requirements before designs.",
    content: `## Do not start with a design

If you ask an assistant for a robot, it will give you one. Whether it is the right one depends on a problem you have not yet stated.

## Write the problem in two sentences

What must happen, and what must never happen? "Reach the goal within 40 seconds. Never fall into a pit."

## Then ask

Give the assistant the problem, not the solution, and ask for options.${TRY("Problem First", "Write the two sentences before you open the workshop. ")}`,
  },
  {
    title: "Write a spec", slug: "write-a-spec", duration_minutes: 12,
    description: "Measurable requirements.",
    content: `## A requirement you can check

"Reliable" cannot be checked. "Clears at least 8 of 10 maps on Stress ×10, within a cost of 62 and a mass of 24" can.

## What a short spec has

The goal, the numbers that define success, the limits, and what is out of scope.

## Spec, then design

Paste the spec into the request and ask the assistant to say which lines it cannot meet.${TRY("Write the Spec", "Turn the goal into numbers. ")}`,
  },
  {
    title: "Ask for alternatives", slug: "ask-for-alternatives", duration_minutes: 12,
    description: "Competing designs.",
    content: `## One answer is a guess

Ask for three designs that differ in an important way: one cheap, one tough, one fast. Then compare them.

## Compare against the spec

Make a small table: each design, what it costs, what it risks, whether it meets the spec.

## Choose, and know why

The assistant can list options. You pick, and you can say why.${TRY("Three Designs", "Ask for three, and compare them against your spec. ")}`,
  },
  {
    title: "Challenge the LLM", slug: "challenge-the-llm", duration_minutes: 12,
    description: "Red-team its proposal.",
    content: `## Ask it to attack its own answer

"Assume this design fails. What are the three most likely reasons?" Assistants are often better at finding faults than at spotting their own.

## Judge the objections

Some are real, some are not. Check each against the briefing and the runs.

## Do not change what is not broken

Only act on an objection you can confirm.${TRY("Red Team", "Ask what could go wrong with Version 1 and with the assistant's own proposal. ")}`,
  },
  {
    title: "Test before you trust", slug: "test-before-you-trust", duration_minutes: 12,
    description: "Verification plans.",
    content: `## Plan the test first

Before you run anything, write what you will run, how many times, and what result would make you change the design.

## Predict, then run

Write a prediction. If the result surprises you, you have learned something about the system.

## Keep the plan honest

A test that cannot fail is not a test.${TRY("Verify First", "Write the plan before you press Stress ×10. ")}`,
  },
  {
    title: "Risk and uncertainty", slug: "risk-and-uncertainty", duration_minutes: 12,
    description: "What you do not know.",
    content: `## Three kinds of not knowing

What you know you do not know, such as where the hazards are. What you could find out, such as by running more maps. What you have not thought of.

## Write the list

Known unknowns, and how you could reduce each. For the unknown ones, leave margin.

## Ask for the missing ones

"What am I not considering?" The answer is a prompt for your own thinking, not a complete list.${TRY("Known Unknowns", "List what the briefing does not tell you. ")}`,
  },
  {
    title: "Reviewing like a peer", slug: "reviewing-like-a-peer", duration_minutes: 12,
    description: "Checking work against the spec.",
    content: `## Review against the spec, not against taste

Take each line of the spec and ask whether the work meets it. Say yes, no or unknown, and give the evidence.

## Be specific

"Fails 3 of 10 maps, all by falling in a pit" is more useful than "not robust".

## Review the assistant's work as you would a colleague's

Politely, and without assuming it is right.${TRY("Peer Review", "Check Version 1 against the spec, line by line. ")}`,
  },
  {
    title: "Document the decision", slug: "document-the-decision", duration_minutes: 12,
    description: "A short engineering record.",
    content: `## Why you chose it

A decision record is short: the problem, the options, the choice, the reasons, and what would change your mind.

## Future you will thank you

In a month you will not remember why you picked armour over speed. The record will.

## Draft with the assistant, own the content

Let it tidy the wording. Every claim in the record must be one you can stand behind.${TRY("Design Record", "Write the record for your final design. ")}`,
  },
  {
    title: "When not to use the LLM", slug: "when-not-to-use-the-llm", duration_minutes: 12,
    description: "Limits and responsibility.",
    content: `## Some things are yours

Deciding what matters, judging safety, and taking responsibility for the result. An assistant can advise on these. It cannot carry them.

## Where an assistant is weak

Facts it cannot check, numbers it cannot run, and anything where being wrong hurts someone. For those, check against a real source or a real test.

## A simple rule

If you could not explain and defend the answer without the assistant, you are not ready to use it.${TRY("Your Call", "The assistant can advise. You make the decision. ")}`,
  },
  {
    title: "Capstone", slug: "capstone", duration_minutes: 20,
    description: "Spec, design, test, report.",
    content: `## The whole loop

1. State the problem.
2. Write the spec, with numbers.
3. Ask for alternatives and compare them.
4. Attack the favourite.
5. Write the test plan, then run it.
6. List what you do not know.
7. Record the decision.
8. Report what was and was not shown.

## The capstone

Do all eight for one mission, and keep your notes. The result matters less than whether every claim in your report is true.${TRY("Capstone Mission", "Do the full loop and write it up. ")}`,
  },
];
