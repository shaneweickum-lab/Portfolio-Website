/**
 * Course 8 of the Proving Ground curriculum: Teams of Machines. DRAFT for the author to edit. Lesson N pairs with guided
 * challenge N. Seeded unpublished by scripts/seed-teams.mjs.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const TEAMS_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Teams of Machines: Splitting a Job Between Robots",
  slug: "teams-of-machines",
  description:
    "Ten lessons on splitting a job between a robot and a scout: what each one senses, what they say to each other, who decides, what happens when the link goes quiet, and how to find which machine is at fault. You write the plan with an AI assistant before any code.",
  level: "advanced",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}`;

export const TEAMS_LESSONS: LessonSeed[] = [
  {
    title: "Why two machines", slug: "why-two-machines", duration_minutes: 12,
    description: "Splitting a job.",
    content: `## One machine, two jobs

A single robot has to look and move at once, and what it carries limits what it can sense. A small scout can go ahead, look, and report. The main robot can then be simpler.

## What a split costs

A second machine costs budget, and the two have to agree on how to talk. A team is only better if the split saves more than it costs.

## Ask the LLM about the job, not the code

Describe the whole job and ask: "What are the separate jobs here, and which machine could do each?" Read the answer before asking for any code.${TRY("Scout Ahead", "Fit the scout bay and see what the scout can do that the robot alone cannot.")}`,
  },
  {
    title: "A scout's job", slug: "a-scouts-job", duration_minutes: 12,
    description: "What the scout should report.",
    content: `## Report what the other machine cannot know

In this challenge the robot carries no goal beacon. Only the scout knows where the goal is. The scout's useful report is the goal's position, or a direction towards it.

## Small and regular

Pick a few numbers and say what each one means. Two numbers sent every cycle are easier to use than a paragraph of status.

## Tell the LLM both sides

Give the LLM both machines' sensors and ask for both programs together. A program written for only one half of a team usually assumes things the other half does not do.${TRY("Eyes Up", "Describe what the scout can sense and what the robot can sense, then ask for both programs.")}`,
  },
  {
    title: "Messages", slug: "messages", duration_minutes: 12,
    description: "Short, fixed-format messages.",
    content: `## A message is a contract

The scout sends a number on a channel. The robot reads a number on a channel. If they do not agree on which channel means what, the robot reads nonsense or nothing.

## Write the contract down

A short table: channel 0 is the scout's x position, channel 1 is its y position. Put it at the top of both programs as a comment, and paste it into every request to the LLM.

## When a pair fails, check the table first

The simplest team bug is a mismatch. Read both programs and compare channel numbers before anything else.${TRY("Signal Check", "The robot you are given listens on different channels from the ones the scout uses. Find the mismatch and fix the smaller side.")}`,
  },
  {
    title: "Role split", slug: "role-split", duration_minutes: 12,
    description: "Who decides what.",
    content: `## Decide who decides

In any team someone makes each decision. If the scout decides where to go and the robot decides how to get there, say so. If both decide, they will disagree.

## A door that needs a button

Some jobs need an action in one place before progress in another. The robot has to find and press a button, then pass through the door. Write the order: find, press, wait, go.

## Ask for a plan before code

Ask the LLM: "List the stages, what each stage needs to be true to start, and what makes it finished." Check the stages against what you know of the map type. Briefings give kinds of hazard, never positions.${TRY("Chain of Command", "Write the stages first, then have your LLM turn them into a program.")}`,
  },
  {
    title: "Lost contact", slug: "lost-contact", duration_minutes: 12,
    description: "Design for silence.",
    content: `## Links go quiet

A scout can run out of battery, fall in a pit, or be out of range. A robot that waits for the next message waits forever.

## A message you heard is old

Reading a channel gives you the last value sent, not necessarily a recent one. If the scout stopped sending, the robot still sees an old position and may head to it and circle there. Decide how long a message stays trusted, and use your own sensors after that.

## Two rules

1. Give the robot something of its own to fall back on, such as its beacon.
2. Give every message an age limit.

Ask the LLM: "What should this robot do when it has heard nothing for five seconds?"${TRY("Radio Silence", "The scout stops reporting after a few seconds. The robot you are given never moves without news. Give it a fallback and a time limit on what it trusts.")}`,
  },
  {
    title: "Cargo", slug: "cargo", duration_minutes: 12,
    description: "Carrying and delivering.",
    content: `## Delivering is a different goal

Reaching the goal is not enough if there is something to carry. The crate has to be in the goal zone, so the job has a fetch, a carry and a drop, with a door in the way.

## Heavy changes everything

A loaded robot is heavier and slower. Plan for it in budget and in motor choice, not only in code.

## Stage the plan

Write the stages: reach the crate, take it, open the door, deliver. Ask the LLM to check that each stage has a start condition and a finish condition.${TRY("Cargo Run", "Plan the stages before you write any code.")}`,
  },
  {
    title: "Machines and doors", slug: "machines-and-doors", duration_minutes: 12,
    description: "Buttons, doors, lifts.",
    content: `## The world has state

Doors, buttons and lifts change. A lift will not move until it has been called, and will not stop where you want until you ask. Your program has to wait for the right state, not hurry on.

## Sense, then act

Prefer "wait until the door is open" to "wait three seconds". Timers break when the machine is slower or faster than you expected.

## Ask for the state machine

A good request: "Write this as a short list of states, with what triggers each change." Read the list. Then ask for code.${TRY("Lift Lobby", "Press the button, wait for the lift, then get in.")}`,
  },
  {
    title: "Multi-stage plans", slug: "multi-stage-plans", duration_minutes: 12,
    description: "Stages with their own goals.",
    content: `## A long mission is a chain of short ones

Three checkpoints in order is three small navigation jobs. The beacon points at the next one, so the same behaviour repeats three times, with hazards between.

## Do not lose the stage

If the program forgets which stage it is in, it can drive back to an earlier one. Say how it knows.

## Test each stage on its own first

Ask the LLM to help you describe each stage as a separate test. Then run the whole thing.${TRY("Stage by Stage", "Three stops in order, with pits and a drone between them.")}`,
  },
  {
    title: "Debugging a team", slug: "debugging-a-team", duration_minutes: 12,
    description: "Which machine failed?",
    content: `## The pair fails, so which half?

When a team loses, look at each machine separately. Does the robot do what its program says? Does the scout do what its program says? Often one half is faithful and the other is wrong.

## Check them one at a time

Replace one machine's program with a very simple one, such as driving straight, and see whether the other half is the cause. Change one thing at a time.

## Give the LLM evidence

Tell it: "The robot follows the scout exactly. The pair still falls into pits. Here is each program." It can then help you spot a scout that steers the wrong way, or one that gets too far ahead.${TRY("Whose Fault", "The robot is faithful. Look at the scout.")}`,
  },
  {
    title: "Mission design", slug: "mission-design", duration_minutes: 12,
    description: "Writing the plan before the code.",
    content: `## Plan first

For a mission with stages and two machines, write a short plan: the stages, who does what at each stage, what the machines say to each other, and what happens if contact is lost.

## Four lines per stage

- What is true at the start?
- What does each machine do?
- What message passes between them?
- What counts as finished, and what happens on failure?

## Have the LLM critique the plan

Paste the plan and ask: "What is missing? What could go wrong at the hand-over?" Decide which points to take.${TRY("Staged Mission", "Write the plan first, then build to it.")}`,
  },
];
