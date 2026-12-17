/**
 * Course 6 of the Proving Ground curriculum: Budgets and Trade-offs. DRAFT for the author to edit. Lesson N pairs with guided challenge N.
 * Seeded unpublished by scripts/seed-trade-offs.mjs. The facts about armour, motors, batteries and flotation are measured on this
 * game's simulator and say nothing about real robots.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const TRADEOFF_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Budgets and Trade-offs: Choosing Between Good Options",
  slug: "trade-offs",
  description:
    "Ten lessons on comparing designs by cost, weight, speed and risk, getting an AI assistant to lay out the options, and writing down why you chose one. Each challenge has a budget that will not stretch to everything. Ten more are waiting at the end.",
  level: "intermediate",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Several different designs can win it. Check yours with **Stress ×10**.`;

export const TRADEOFF_LESSONS: LessonSeed[] = [
  {
    title: "Everything costs", slug: "everything-costs", duration_minutes: 12,
    description: "Cost, mass and battery together.",
    content: `## Three budgets at once

Every part has a **cost**, a **mass** and some **power draw**. The mission gives you limits on cost and mass. Add a time limit, and you have three things pulling in different directions.

## No free upgrades

A tougher hull weighs more. A bigger motor costs more. A longer battery weighs more. If something seems free, you have not found its price yet.

## Make the price visible

Ask your assistant for a table: each part, its cost, its mass. Then add it up yourself.${TRY("Skyline Run", "This is an original mission with several floors; no robot is supplied. ")}`,
  },
  {
    title: "Heavy or light", slug: "heavy-or-light", duration_minutes: 12,
    description: "Hull choices.",
    content: `## What a hull does

A heavy, armoured hull survives hits from crushers and sweepers. It is also slow. A light hull is quick and fragile.

## In this game

On the maps with crushers, a light hull loses most runs. A heavy one wins most, but a short clock can beat it. The best answer often sits in the middle, with a bigger motor to make up the speed.

## Ask for the trade

"I need a design that survives two crushers and finishes in 18 seconds. Give me two options and say what each one gives up."${TRY("Heavy or Light", "The clock is 18 seconds. ")}`,
  },
  {
    title: "Power and range", slug: "power-and-range", duration_minutes: 12,
    description: "Battery against speed.",
    content: `## More is not always better

A bigger battery holds more energy, but weighs more, which slows the robot and uses up your mass limit. In this game, most runs finish with plenty of energy left in a small battery. A big battery is mostly extra weight.

## Check, do not assume

Look at the telemetry after a run: how much battery was left? If it is nearly full, you carried weight you did not need.

## A real robot is different

In real life, batteries matter more. A game result tells you nothing about a real robot's endurance. Treat this as a way to practise the reasoning, not a rule for hardware.${TRY("Last Drop", "The battery is the part to question. ")}`,
  },
  {
    title: "Motors and wheels", slug: "motors-and-wheels", duration_minutes: 12,
    description: "Drive and motor pairings.",
    content: `## A motor buys speed

A larger motor costs more and weighs more, and drives the robot faster. When the clock is tight, speed is what you are buying.

## Match the part to the job

Some hazards need a cheap fix: flotation handles water, a ground scanner handles pits. A short clock needs a motor. Spend where the problem is.

## Ask the assistant to pair them

"The hazard is three tide channels and the clock is 12 seconds. Which part solves the water, and which solves the time?"${TRY("Right Tool", "Water and a short clock need two different parts. ")}`,
  },
  {
    title: "The cheapest that works", slug: "the-cheapest-that-works", duration_minutes: 12,
    description: "Minimum viable design.",
    content: `## Start from nothing

List what the robot must do. Add only the parts that do it. Everything else stays out.

## Why it is useful

A minimal design is the baseline: it shows you what each extra part really adds. If an expensive part does not change the result, it was not needed.

## Ask for a stripped-down version

"Remove every part that does not change the outcome. What is the cheapest robot that still wins this mission?"${TRY("Penny Pincher", "The budget leaves almost no spare. ")}`,
  },
  {
    title: "Spend where it matters", slug: "spend-where-it-matters", duration_minutes: 12,
    description: "Putting the budget on the weak point.",
    content: `## Find the weak link

A chain breaks at its weakest point. A robot loses at its weakest point too. Look at how runs end: if most losses are pits, extra armour will not help.

## Spend there first

Put your money on the cause of most failures. Leave the rest as cheap as you can.

## Re-check

Once the biggest cause is fixed, a new one shows up. Run Stress ×10 again and look at the causes.${TRY("Weak Link", "A crusher and two pits both threaten you. ")}`,
  },
  {
    title: "Ask for trade-offs", slug: "ask-for-trade-offs", duration_minutes: 12,
    description: "Prompting for pros and cons.",
    content: `## A good prompt

"Give me three designs for this mission. For each, list the cost, the mass, what it is good at and what it gives up. Then recommend one and say why."

## Check the numbers

Your assistant can mis-add. Check that each option fits the budget. Course 3 taught you how.

## You choose

The assistant lays out options. You decide, because you know what matters to you.${TRY("Pros and Cons", "Two sweepers. Ask for options, compare them, then run two. ")}`,
  },
  {
    title: "Decide and defend", slug: "decide-and-defend", duration_minutes: 12,
    description: "Writing down why.",
    content: `## A decision record

Three lines are enough:

- **I chose:** the design.
- **Because:** the one or two reasons that tipped it.
- **I gave up:** what the other options would have given.

## Why write it

When something goes wrong, the record shows what you knew. When it goes right, you can repeat it.

## Show it to the assistant

Ask: "What is the weakest part of this reasoning?" Then judge the answer.${TRY("Decision Record", "Write your three lines before you run it. ")}`,
  },
  {
    title: "Optimise one number", slug: "optimise-one-number", duration_minutes: 12,
    description: "Tuning for score or for time.",
    content: `## Pick one

You cannot optimise everything at once. Pick the number that matters most for this job (here, time) and let the others stay within their limits.

## Know what you give up

A faster robot is usually costlier or more fragile. That is fine if you chose it.

## A target helps

"Reach the goal in under eight seconds, on a budget of 60." A target turns a vague wish into a design problem.${TRY("Fast and Cheap", "Only one design really fits. ")}`,
  },
  {
    title: "When to pay more", slug: "when-to-pay-more", duration_minutes: 12,
    description: "Cost of failure versus cost of parts.",
    content: `## What does failure cost?

A cheap robot that fails often is not cheap. A part is worth buying if it prevents a loss that costs more than the part.

## A quick sum

If armour costs 16 and turns a 30% win rate into 90%, the trade is clear.

## But watch out for over-buying

If a part does not change the result you measured, do not pay for it.${TRY("Vault Run", "This is an original mission. No robot is supplied. ")}`,
  },
];
