/**
 * Course 7 of the Proving Ground curriculum: Designs That Survive. DRAFT for the author to edit. Lesson N pairs with guided
 * challenge N. Lesson 9 points at the Field Certificate in the Trials scene; lesson 10 at Proving Finals.
 * Seeded unpublished by scripts/seed-robust.mjs.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const ROBUST_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Designs That Survive: Testing Beyond One Lucky Run",
  slug: "designs-that-survive",
  description:
    "Ten lessons on testing a design across many layouts, listing how it can fail, leaving margins, fixing causes instead of tuning symptoms, and planning tests with an AI assistant. Each challenge supplies a design that looks good once and fails often. The course ends with the certification trials.",
  level: "advanced",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Your target is to clear at least 8 of 10 maps with **Stress ×10**.`;

export const ROBUST_LESSONS: LessonSeed[] = [
  {
    title: "One lucky run", slug: "one-lucky-run", duration_minutes: 12,
    description: "Why a single win proves little.",
    content: `## A win is a sample of one

Each launch generates a new map. A robot that wins this one may lose the next. If you stop at the first win, you have learned almost nothing about the robot.

## How lucky can a design be?

A robot that wins 50% of maps wins any single run half the time. Two wins in a row happens a quarter of the time. That is not rare.

## Ten maps

Stress ×10 runs ten fresh maps. It is still a small sample, but it separates a design that wins most from one that wins sometimes.${TRY("Field Test", "Version 1 may win your next run. ")}`,
  },
  {
    title: "Many maps", slug: "many-maps", duration_minutes: 12,
    description: "Testing across seeds.",
    content: `## Test the way you will be judged

You will meet maps you have not seen. So test on maps you have not tuned on. If you tune on one map and test on the same map, you are testing your memory.

## Fixed seeds for fair comparison

Certification trials use a fixed list of maps so a result can be repeated and compared. They are listed, not secret. They test that a design holds up across layouts.

## Read the spread

Not just "7 of 10" but "which three failed and why."${TRY("Five Maps", "Check Version 1 on ten maps before you decide anything. ")}`,
  },
  {
    title: "Failure modes", slug: "failure-modes", duration_minutes: 12,
    description: "List how it can fail.",
    content: `## Ask: how can this lose?

A robot in this game can end a run by falling into a pit, being destroyed, running out of battery or running out of time. Each is a **failure mode**.

## List them first

Before changing anything, write down which ones you see in Stress ×10, and how often. The most common is the one to fix first.

## Ask your assistant

"Here are my ten results and their causes. Which failure should I address first, and what would address it?"${TRY("Failure List", "Look at the causes in the stress banner. ")}`,
  },
  {
    title: "Margins", slug: "margins", duration_minutes: 12,
    description: "Safety margins on speed and power.",
    content: `## Do not run on the edge

A design that works exactly at its limits fails when anything is a little off. Leave **margin**: a rule that triggers a little early, a reading with some slack.

## An example

A ground scanner sees only 2.5 units ahead. A robot driving fast has little time to react. Reacting a bit earlier, or slowing near edges, buys margin.

## Margin costs something

More margin is slower or costlier. Choose how much on purpose.${TRY("Safe Margin", "Pits punish a design that cuts it fine. ")}`,
  },
  {
    title: "Hazards by kind", slug: "hazards-by-kind", duration_minutes: 12,
    description: "Pits, floods, belts, drones, crushers.",
    content: `## Different hazards, different answers

In this game: a **pit** is avoided by sensing the ground. A **tide channel** is handled by flotation. A **crusher** or **sweeper** is survived with armour and speed. Matching the answer to the hazard is half the work.

## When there are several

Handle the one that causes the most losses first. Then the next.

## Describe each separately

"For pits, do this. For water, do that." Keeping them separate keeps the program readable.${TRY("Hazard Mix", "A crusher, water and a pit. ")}`,
  },
  {
    title: "Edge cases", slug: "edge-cases", duration_minutes: 12,
    description: "Worst-case layouts.",
    content: `## The rare bad layout

Some layouts are much worse than most. A design that only handles typical ones will fail those. Ask: what is the worst layout, and can we survive it?

## Find them

Run Stress ×10 more than once. Look at the ones that failed. What do they have in common?

## Design for the worst, not the average

If you survive the worst layout you will usually survive the rest.${TRY("Worst Start", "Two crushers make some layouts brutal. ")}`,
  },
  {
    title: "Harden, do not tune", slug: "harden-do-not-tune", duration_minutes: 12,
    description: "Fix the cause across maps.",
    content: `## Tuning versus hardening

**Tuning** adjusts numbers to improve one result. **Hardening** removes a weakness so the design survives a whole class of problems.

## How to tell

If changing a number helps one map and hurts another, you are tuning. If a change makes a failure mode disappear, you are hardening.

## Ask for the cause

"What does this robot lack that makes it lose to sweepers?" An answer about a missing ability is a hardening answer.${TRY("Harden It", "Two sweepers and water. ")}`,
  },
  {
    title: "Test plan", slug: "test-plan", duration_minutes: 12,
    description: "Writing a short test plan with the assistant.",
    content: `## Plan before you test

A short plan has three lines:

- **What I will change.**
- **What I expect to happen, and why.**
- **How I will check it** (Stress ×10, and which number).

## Why it helps

It stops you changing things at random and it makes surprises obvious. If the result is not what you predicted, you learned something.

## Let the assistant draft it

"Draft a three-line test plan for adding flotation, and tell me what result would prove it wrong."${TRY("Test Plan", "Write the plan before you change the robot. ")}`,
  },
  {
    title: "Certify", slug: "certify", duration_minutes: 12,
    description: "Passing a certification trial.",
    content: `## A formal test

The **Trials** scene runs one design across a fixed list of maps and tells you if it passes. The **Field Certificate** crosses Tidal Crossing on five different maps and needs four wins.

## What it proves

That your design holds up across layouts, on those maps, under the stated budget. It does not prove anything about a real robot. Certificates are stored only in your browser.

## Before you try

Run Stress ×10 yourself first. If you cannot clear eight, the certificate will not come.

## Try it in the Proving Ground

Open the Trials from the Proving Ground menu and attempt the **Field Certificate**. There is no flawed robot supplied: use everything from this course.`,
  },
  {
    title: "Transfer", slug: "transfer", duration_minutes: 12,
    description: "A design that carries between missions.",
    content: `## One design, many missions

A design tuned to one mission often fails on another. A **transferable** design works on several: it senses, it has margins and it was hardened, not only tuned.

## The Transfer Certificate

It runs one design on one map from each of five missions, each under its own budget. That is a strong test of whether you built something general.

## What to carry forward

Sensing, margins, a test plan and a record of why. Those travel.${TRY("Proving Finals", "This is an original mission. No robot is supplied: bring a design that holds up. ")}`,
  },
];
