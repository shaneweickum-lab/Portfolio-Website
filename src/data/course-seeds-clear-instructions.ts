/**
 * Course 2 of the Proving Ground curriculum: Clear Instructions. DRAFT for the author to edit. Lesson N pairs with guided
 * challenge N. Seeded unpublished by scripts/seed-clear-instructions.mjs. Same content policy as the other tech courses.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const CLEAR_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Clear Instructions: Prompts That Fit the First Time",
  slug: "clear-instructions",
  description:
    "Ten lessons on writing requests an AI assistant can get right: goals, facts, limits, examples, formats and options. Each lesson has a robot challenge with a short clock and a tight budget, so vague requests show up quickly. Ten extra practice challenges are waiting at the end.",
  level: "beginner",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Win it, or note exactly what went wrong and what you would ask differently.`;

export const CLEAR_LESSONS: LessonSeed[] = [
  {
    title: "Goal, then details", slug: "goal-then-details", duration_minutes: 12,
    description: "Lead with the outcome, then add what is needed.",
    content: `## The first sentence matters most

Start every request with the **result you want**. Details come after. "I need a robot program that reaches the beacon in under 20 seconds, then here is what I know about the map" is easier to answer well than a pile of details with no point.

## A simple shape

1. **Goal.** What success looks like.
2. **Facts.** What the assistant cannot see.
3. **Limits.** What it must stay within.
4. **Format.** What you will do with the reply.

You will practise each of these in this course. This lesson is only the first.

## Why it works

The assistant reads your whole message before answering. When the goal comes first, everything after is read in light of it.${TRY("Fetch the Beacon", "The clock is short this time. ")}`,
  },
  {
    title: "Give it the facts", slug: "give-it-the-facts", duration_minutes: 12,
    description: "Paste in the briefing, the budget and the parts you have.",
    content: `## It only knows what you tell it

The assistant cannot see the mission screen. If the budget is 60, say 60. If the map has two or three boulders, say so. Do not make it guess a number you can read.

## Facts worth including

- **The budget and the weight limit**, in numbers.
- **The time limit.**
- **The hazards listed in the briefing.** Kinds and counts are given; positions are never shown, so do not invent them.
- **What you already tried.**

## Do not pad

Include facts that change the answer. Leave out the rest.${TRY("Budgeted Build", "Quote the budget in your message. ")}`,
  },
  {
    title: "Name the limits", slug: "name-the-limits", duration_minutes: 12,
    description: "Cost, mass and time as constraints the answer must respect.",
    content: `## An answer that does not fit is not an answer

An assistant will happily design a robot that costs twice your budget unless you tell it not to. State limits as **hard rules**: "Total cost must be 55 or less. Total mass must be 22 or less."

## Ask it to check its own sum

Add: "Add up the cost and mass and show me the total." Then check the total yourself. This is the first step towards the checking habit you will build in Course 3.

## When it does not fit

If the design is over, say by how much: "It is 8 over on cost. Which part can I drop?"${TRY("Light Load", "Mass is the tight limit. ")}`,
  },
  {
    title: "Show an example", slug: "show-an-example", duration_minutes: 12,
    description: "A sample often beats a description.",
    content: `## Show, then ask for a change

Instead of describing what you want in words, paste a robot that already works and say what to change: "Here is a robot that reaches the goal on open ground. Keep its structure, and add a way to avoid a hidden pit."

## Why it works

The example fixes the format, the style and the level of detail in one move. The assistant only has to decide the change.

## Keep the example short

A long example buries the point. Paste only the part that matters, or say which part to copy.

## Say what to keep

"Keep the part list. Only change the program." Without it, you may get everything rewritten.${TRY("Copy This Shape", "Start from a robot that worked in an earlier lesson. ")}`,
  },
  {
    title: "Ask for a format", slug: "ask-for-a-format", duration_minutes: 12,
    description: "Request a reply you can paste directly.",
    content: `## The game reads one format

The Proving Ground reads a robot written in its own layout. A friendly paragraph about the robot will not start a run. Ask for the exact layout and nothing else: "Reply with only the robot, no explanation, in the game's format."

## When you want both

If you also want the reasoning, ask for it **after** the robot, clearly separated: "Then, under a line, explain in three sentences."

## Check the first line

Before you paste, glance at the reply. Does it begin the way the rules said? If not, ask for it again.${TRY("Exact Format", "A reply in the wrong layout will not even start. ")}`,
  },
  {
    title: "Say what NOT to do", slug: "say-what-not-to-do", duration_minutes: 12,
    description: "Negative constraints, and when they help.",
    content: `## Rules that rule things out

Some limits are easiest to state as a ban. "Do not skip any checkpoint." "Do not use a sensor I did not list." Short and unmistakable.

## Pair a ban with a reason

"Do not drive straight at the goal, because there is a pit near the line." Reasons help the assistant make a good choice in cases you did not list.

## Do not overdo it

A long list of bans reads like noise. Keep the few that matter.${TRY("No Shortcuts", "Skipping a checkpoint does not count. ")}`,
  },
  {
    title: "Ask for options", slug: "ask-for-options", duration_minutes: 12,
    description: "Two or three designs to compare before you commit.",
    content: `## The first idea is not the only idea

Ask: "Give me two different designs, and say what each one gives up." You choose, instead of accepting whatever came first.

## Compare on the numbers

Total cost, total mass, speed. A faster motor costs more and weighs more. Seeing the trade-off written down is the point.

## Then pick one

"I choose the second. Write it out in the game's format."

## A short clock changes the answer

When time is very short, the cheapest motor may be too slow. Ask the assistant which option is fastest, then check that it still fits the budget.${TRY("Pick a Winner", "The cheapest motor is too slow here. ")}`,
  },
  {
    title: "Give it a role", slug: "give-it-a-role", duration_minutes: 12,
    description: "When a role helps, and when it does not.",
    content: `## A role sets the tone

"Act as a careful robot engineer who checks the budget before answering" gives the reply a particular style: more cautious, more explicit about checks.

## What a role cannot do

A role does not give the assistant knowledge or senses it does not have. It still cannot see your map. It can still be wrong. A confident tone is a style, not proof.

## Use it for the manner, not the facts

Good: "Explain like I am new to this." Good: "Be strict about my limits." Not enough on its own: "You are the world's best robot designer."${TRY("Mission Engineer", "Two patrol drones are on the map. ")}`,
  },
  {
    title: "Break big asks up", slug: "break-big-asks-up", duration_minutes: 12,
    description: "One step per message.",
    content: `## Big requests hide small mistakes

"Design the robot, write the program, add timing for the shutter and make it cheap" is four jobs. If the reply is wrong, you cannot tell which job failed.

## A better order

1. Get a robot that drives to the goal.
2. Run it. Look at what happened.
3. Then ask for the next improvement.

## Each step gets checked

Because every step is small, every result tells you something. This is the beginning of the loop you will study properly in Course 4.${TRY("Two-Step Crossing", "Get the driving right first, then the timing. ")}`,
  },
  {
    title: "A prompt you can reuse", slug: "a-prompt-you-can-reuse", duration_minutes: 12,
    description: "Turn a good request into a template.",
    content: `## Write it once

When a request works, keep it as a template, with blanks for what changes:

> Goal: reach the beacon in under [TIME] seconds.
> Budget: cost [COST] or less, mass [MASS] or less.
> Hazards: [FROM THE BRIEFING].
> Reply with only the robot in the game's format.

## The template is your checklist

Goal, facts, limits, format: the same shape from lesson 1. Filling it in reminds you of what you would otherwise forget.

## Improve it over time

Each time a reply misses, ask whether a line in your template would have prevented it. If yes, add the line.${TRY("Shifting Vault", "This original mission has moving walls, belts and a drone. Use your template. ")}`,
  },
];
