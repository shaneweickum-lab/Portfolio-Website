/**
 * Course 5 of the Proving Ground curriculum: Sensing the World. DRAFT for the author to edit. Lesson N pairs with guided
 * challenge N. No robot is supplied: you design the sensing. Seeded unpublished by scripts/seed-sensing.mjs.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const SENSING_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Sensing the World: Robots That React",
  slug: "sensing-the-world",
  description:
    "Ten lessons on giving a robot senses and a way to use them, and on getting an AI assistant to write that logic from a plain description. Rangefinders, a ground scanner, a goal beacon, memory, noise, and what changes when you cannot see the map. Ten more challenges follow, untaught.",
  level: "intermediate",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Check your result with **Stress ×10**.`;

export const SENSING_LESSONS: LessonSeed[] = [
  {
    title: "Why sensors", slug: "why-sensors", duration_minutes: 12,
    description: "Open loop versus feedback.",
    content: `## Acting blind

A program that just drives, without reading anything, is **open loop**: it does the same thing no matter what happens. It works only if the world never surprises it.

## Feedback

A robot that reads something, decides, then acts again is using **feedback**. It can correct itself. Almost every useful robot works this way.

## Sensors cost something

Each sensor adds cost, mass and a little power draw. Choose the ones that earn their place.${TRY("Gale Ridge", "This is an original mission with wind. No robot is supplied. ")}`,
  },
  {
    title: "Distance sensing", slug: "distance-sensing", duration_minutes: 12,
    description: "If something is close, turn.",
    content: `## The front rangefinder

It reports how far the nearest solid thing is straight ahead, up to a maximum of 12, with some noise. A simple rule uses it: "if the distance is under 4, turn."

## What it cannot tell you

It sees solid objects ahead. It does not see a hole in the ground, because a hole is not an object.

## Ask for the rule in words

"If the front distance is under four, turn right until it is clear." Your assistant can turn that into a program, and you can read it back.${TRY("Rangefinder", "Boulders are easy; the pits are the problem. ")}`,
  },
  {
    title: "Finding the goal", slug: "finding-the-goal", duration_minutes: 12,
    description: "Steering toward a signal.",
    content: `## The goal beacon

It gives you a bearing toward the goal: positive means the goal is to your right, negative to your left, and it is a little noisy. Steering means turning toward it in proportion.

## Two sensors, two jobs

The beacon tells you **where to go**. The ground scanner tells you **where not to**. A robot usually needs both.

## The ground scanner

It reports the terrain under you and about 2.5 units ahead: floor, water, pit or belt. That small lookahead is all the warning a fast robot gets.${TRY("Follow the Beacon", "You will need both sensors. ")}`,
  },
  {
    title: "Remembering", slug: "remembering", duration_minutes: 12,
    description: "Using memory in a program.",
    content: `## One tick at a time

The program runs once every tick, from the top, 20 times a second. Ordinary variables reset each tick. **Memory** survives.

## Why memory matters

Spotting a pit takes one tick. Backing away from it takes several. Without memory the robot forgets it is backing away, and drives forward again.

## A pattern

Set a memory value when you see the problem: "stay in avoid mode for eight ticks." Count it down each tick. While it is above zero, keep avoiding.

## Memory is small

A basic computer has room for 16 values. Spend them carefully.${TRY("Memory Lane", "Three pits. One reading is not enough. ")}`,
  },
  {
    title: "Noisy sensors", slug: "noisy-sensors", duration_minutes: 12,
    description: "Why readings jitter.",
    content: `## Real sensors are never perfect

The beacon bearing and the rangefinder jitter a little. A rule that depends on one exact value will flicker: on, off, on.

## Calm rules

- Use **margins**: "under 4" not "exactly 4".
- Use **memory** to hold a decision for a few ticks.
- Do not trust a single reading when the cost of being wrong is high.

## Tell your assistant

"The readings are noisy. Add a margin and hold each decision for a few ticks."${TRY("Static", "Pits and water make a flickering rule expensive. ")}`,
  },
  {
    title: "Several sensors at once", slug: "several-sensors-at-once", duration_minutes: 12,
    description: "Combining readings.",
    content: `## Each sensor sees something different

- The **beacon** sees the goal.
- The **ground scanner** sees terrain.
- The **rangefinder** sees solid things.

## Order matters

Decide which reading wins when they disagree. A common order: avoid a pit first, avoid an obstacle second, steer to the goal third.

## Say the priority out loud

"Safety first: if the ground ahead is a pit, back away. Otherwise if something is close, turn. Otherwise head for the goal."${TRY("Two Eyes", "Boulders and pits at once. ")}`,
  },
  {
    title: "Describe a behaviour", slug: "describe-a-behaviour", duration_minutes: 12,
    description: "Tell the assistant a rule, not a program.",
    content: `## You do not need code words

Describe what the robot should do, in order, in ordinary language, and let the assistant write the program.

## A good description

> Head for the beacon. If the ground scanner says a pit is ahead, stop moving forward, spin on the spot for about half a second, then carry on.

## Then read it back

Ask the assistant to explain its program line by line. Does it match your rule? Course 3 is your guide here.

## Test the behaviour, not the code

Watch the replay: does the robot do what you described?${TRY("Rule of Thumb", "Use a rule in plain words. ")}`,
  },
  {
    title: "Blind Mode", slug: "blind-mode", duration_minutes: 12,
    description: "Working without seeing the map.",
    content: `## Out of sight

In Blind Mode the map is hidden while the robot runs. You see only the robot's instruments and its event log, like a real robot out of sight. You can reveal the map afterwards.

## What it teaches

If your robot only works because **you** watched it, that is not a robot that senses. Blind Mode makes you trust the logic.

## What to do

Read the log. Where did it end? Which reading would have warned it? Then change the program, not the map.${TRY("Blind Crossing", "Blind Mode is switched on for you. ")}`,
  },
  {
    title: "Cycle budgets", slug: "cycle-budgets", duration_minutes: 12,
    description: "Cheap computers and short programs.",
    content: `## A tick has a budget

Every statement and every operation costs one cycle. The basic computer allows 40 per tick; the fast one allows more. If a program uses more, the tick is cut off and the last drive command stays.

## Short is a skill

A cheap robot needs a short program. Ask your assistant: "Make this shorter. It has to fit in 40 cycles."

## Spend cycles on what matters

Safety checks first. Fancy extras last.${TRY("Tiny Brain", "The budget only allows the basic computer. ")}`,
  },
  {
    title: "Reactive and stable", slug: "reactive-and-stable", duration_minutes: 12,
    description: "Avoiding twitchy control.",
    content: `## Fast is not the same as good

A robot that changes its mind every tick shakes, wastes time and can still miss the goal. A calm robot reacts to what matters and ignores small changes.

## How

- **Proportional steering**: turn more when the error is bigger, not all or nothing.
- **Commit** to a dodge for a short while.
- **Use margins** so a reading right on the line does not flip a decision.

## A short clock rewards smooth

Time is lost in wobbles.${TRY("Steady Hands", "Four or five pits and a short clock. ")}`,
  },
];
