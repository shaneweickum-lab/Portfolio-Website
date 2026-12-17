/**
 * Course 3 of the Proving Ground curriculum: Reading the Machine. DRAFT for the author to edit. Lesson N pairs with guided
 * challenge N. Challenges 1 to 8 and 10 hand the learner a robot with a flaw in it. Seeded unpublished by
 * scripts/seed-reading-the-machine.mjs. Same content policy as the other tech courses.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const READING_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Reading the Machine: Checking What an AI Tells You",
  slug: "reading-the-machine",
  description:
    "Ten lessons on not taking an AI's word for it. Each challenge hands you a robot an assistant 'wrote', with a flaw in it that looks fine on the page. You learn to test claims against what actually happened, check numbers, spot invented parts and read code line by line. Ten more flawed robots are waiting at the end.",
  level: "beginner",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. A robot is prepared for you on the mission screen. ${extra}Run it first, say what you think is wrong, and only then fix it.`;

export const READING_LESSONS: LessonSeed[] = [
  {
    title: "It can be wrong", slug: "it-can-be-wrong", duration_minutes: 12,
    description: "Fluent is not the same as correct.",
    content: `## Smooth does not mean true

An AI assistant writes in clear, confident sentences whether it is right or wrong. The tone does not change when it makes a mistake. That is the whole reason this course exists.

## Why it happens

These systems produce likely-sounding text. Most of the time that matches reality. Sometimes it does not, and nothing in the wording warns you.

## What to do about it

You do not need to distrust everything. You need a **way to check**. In the Proving Ground you have the best checker there is: the simulation. A robot either reaches the goal or it does not.

## Your job in this course

Each challenge gives you a robot with a plausible description and a flaw. Treat the description as a claim to test.${TRY("Plausible Nonsense", "The note says the robot steers toward the beacon. ")}`,
  },
  {
    title: "Check against the run", slug: "check-against-the-run", duration_minutes: 12,
    description: "The replay and the debrief are the judge.",
    content: `## What was said versus what happened

When a description and a run disagree, the run wins. Watch the replay. Does the robot do what the description says? "Smooth and careful" should look smooth and careful.

## Read the debrief

The debrief tells you how the run ended and when. A robot that "steers carefully" but drives past the goal has told you something.

## Then say what you saw

When you go back to your assistant, bring the evidence: "The description says it steers. In the replay it barely turns at all." Now the assistant has something real to work with.${TRY("Trust the Replay", "The description is flattering. ")}`,
  },
  {
    title: "Spot a made-up part", slug: "spot-a-made-up-part", duration_minutes: 12,
    description: "Parts and readings that do not exist.",
    content: `## Invented details

Assistants sometimes use a part, a reading or a command that sounds right but is not in the game, or is not on your robot. The game's checker catches this and tells you the line.

## Two kinds of mistake

- **Not in the game at all.** The name is wrong.
- **In the game, but not fitted to your robot.** The program reads a sensor the robot does not carry.

## What to do

Read the error message. It names the problem. Then check your parts list: is the sensor there? Either fit it, or change the program.

## A useful reflex

When something works in the assistant's description but fails in the game, suspect an invented or missing detail first.${TRY("Phantom Sensor", "The game will name the line. ")}`,
  },
  {
    title: "Check the numbers", slug: "check-the-numbers", duration_minutes: 12,
    description: "Add up cost and mass yourself.",
    content: `## Assistants are not calculators

They can add numbers and still get the total wrong, especially when they are listing parts from memory. If a total matters, **add it up yourself.**

## How

List each part's cost and mass from the workshop screen. Add them. Compare with the budget. It takes a minute.

## The game does it too

The workshop shows the totals as you pick parts. The checker also refuses to launch an over-budget robot. Still, learn to do the sum: it tells you which part to change.

## When the claim and the total differ

Say so: "You said 55. The workshop says 96. Which parts did you count?"${TRY("Count the Cost", "The note quotes a total. ")}`,
  },
  {
    title: "Ask how it knows", slug: "ask-how-it-knows", duration_minutes: 12,
    description: "Ask for reasons, not just answers.",
    content: `## A reason you can test

Ask: "Why did you choose that number?" A good answer gives something checkable: "A gain of 1.5 turns hard enough to track the beacon without wobbling." A weak answer is vague or circular.

## Walk through the numbers

Pick any number in the program and ask what it does and what would change if it were doubled or halved. You do not have to trust the answer. You can test it.

## The limit of an explanation

An explanation can be plausible and wrong. Treat it as a hypothesis, then run the robot.${TRY("Show Your Work", "The note says the robot saves battery. Is it actually efficient? ")}`,
  },
  {
    title: "Make it find its own bug", slug: "make-it-find-its-own-bug", duration_minutes: 12,
    description: "Self-review prompts, and their limits.",
    content: `## Ask for a review

"Review this program for mistakes. List each one, and say which line." Often it finds something useful.

## The limits

- It may find a problem that is not there.
- It may miss the real one, especially if it wrote the code and 'agrees' with itself.
- It tends to answer confidently either way.

## Use it as a second pair of eyes, not a judge

Compare what it reports with what you saw in the run. Where they agree, you have a strong lead. Where they differ, trust the run.

## Give it the evidence

"The robot did not turn away from boulders in the replay. Which line is responsible?" is a better review prompt than "check this for bugs."${TRY("Second Look", "The robot should dodge boulders. Does it? ")}`,
  },
  {
    title: "Read a program line by line", slug: "read-a-program-line-by-line", duration_minutes: 12,
    description: "Following simple code yourself.",
    content: `## You can read more than you think

The programs here are short. Read them slowly, one line at a time, and say in plain words what each does. Where it is not clear, ask your assistant, but make the first attempt yourself.

## A few things to look for

- **Conditions the wrong way round.** "If the way ahead is clear, turn" instead of "if blocked."
- **Numbers that look off.** A threshold far larger or smaller than it should be.
- **A line that undoes another.** Something later overwrites an earlier value.

## Say it out loud

"If the front distance is more than 4, turn." Hearing it in words often shows the mistake.${TRY("Line by Line", "One condition is the wrong way round. ")}`,
  },
  {
    title: "Compare two answers", slug: "compare-two-answers", duration_minutes: 12,
    description: "Ask twice and compare.",
    content: `## The same question can give different answers

Ask your assistant the same thing in two fresh chats. Where the answers agree, you have a little more reason to trust them. Where they differ, you have found something to check.

## It is not a vote

Two assistants agreeing does not make an answer correct. They can share the same mistake. Agreement is a hint, not proof.

## What to do with a difference

Find the first place they diverge. Test each against the run. The run decides.${TRY("Two Answers", "One of the assistant's answers is already on the screen. ")}`,
  },
  {
    title: "When to stop trusting", slug: "when-to-stop-trusting", duration_minutes: 12,
    description: "Knowing when to check for yourself.",
    content: `## Raise your guard when

- The answer includes **specific numbers** you did not give.
- It uses a **part or reading** you cannot find.
- It says something is **certain** that you can test.
- The stakes are higher: a long run, a tight budget, a real decision.

## Relax a little when

- You can **check it cheaply** and it passes.
- It matches what you already saw.

## The cheapest check is the best check

A single run costs seconds. Do it before you build a plan on top of an answer.

## Try it in the Proving Ground

Open the challenge **The Gauntlet** from the card below. This one is an original mission with everything on one course, and no flawed robot is supplied: it is your own design. Run it several times before you trust it.`,
  },
  {
    title: "A checking habit", slug: "a-checking-habit", duration_minutes: 12,
    description: "A short checklist before every launch.",
    content: `## A five-line checklist

1. **Does it start?** No errors from the game.
2. **Does it fit?** Cost and mass within the limits, added up by you.
3. **Are the parts real and fitted?** Every sensor the program reads is on the robot.
4. **Does the program say what I think?** Read it line by line.
5. **Did the last run agree with the description?**

## Why it works

Most mistakes in this course are caught by one of these five questions. A checklist is faster than remembering to be careful.

## Make it yours

Add the checks that catch your own usual mistakes. Keep the list short enough that you will actually use it.${TRY("Pre-Flight", "Two things are wrong. Use the checklist to find both. ")}`,
  },
];
