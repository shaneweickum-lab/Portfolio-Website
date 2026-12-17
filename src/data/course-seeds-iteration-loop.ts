/**
 * Course 4 of the Proving Ground curriculum: The Iteration Loop. DRAFT for the author to edit. Lesson N pairs with guided challenge N.
 * Challenges 2 to 9 hand you "version 1" of a robot and a target on Stress x10. Seeded unpublished by scripts/seed-iteration-loop.mjs.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const ITERATION_COURSE: CourseSeed & { wing: "tech" } = {
  title: "The Iteration Loop: Improving a Design With Evidence",
  slug: "the-iteration-loop",
  description:
    "Ten lessons on improving something step by step: run it, look, change one thing, run again. You work with an AI assistant, but the evidence decides. Most challenges start from a robot that partly works and set a target you check with ten runs, because one lucky run proves nothing.",
  level: "intermediate",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Use **Stress ×10** to check your result: it runs your robot on ten fresh maps and tells you how many it cleared.`;

export const ITERATION_LESSONS: LessonSeed[] = [
  {
    title: "Run, look, change", slug: "run-look-change", duration_minutes: 12,
    description: "The loop as a method.",
    content: `## The oldest method there is

1. **Run** it.
2. **Look** at what happened.
3. **Change** something, on purpose.
4. Go back to 1.

Everything in this course is a way of doing those four steps better. Beginners tend to skip step 2 and jump from running to changing: they change something because it feels like they should.

## Where your assistant fits

Your assistant is most useful in step 3, but only if step 2 gave it something real to work with. A change with no evidence behind it is a guess.

## Start the habit now

Before you ask for any change, say in one sentence what you saw.${TRY("Rolling Thunder", "This is an original mission with rolling boulders, no flawed robot is supplied. Run it, look, then change one thing. ")}`,
  },
  {
    title: "One change at a time", slug: "one-change-at-a-time", duration_minutes: 12,
    description: "Why changing five things hides the cause.",
    content: `## Why not change everything?

If you change five things and the result improves, you do not know which one helped. If it gets worse, you do not know which one hurt. One change at a time means every result tells you something.

## It feels slow, and it is faster

Fixing a problem by trial and error takes longer than fixing it by learning what the problem is.

## Ask your assistant for one change

"Suggest the single most likely cause and one change that tests it. Do not change anything else."

## Look for the biggest lever

In the challenge, one of the robot's parts is clearly working against it. Look at how runs end in the debrief.${TRY("Single Variable", "Version 1 is supplied. ")}`,
  },
  {
    title: "Write down what changed", slug: "write-down-what-changed", duration_minutes: 12,
    description: "A change log you can hand to the assistant.",
    content: `## Memory is unreliable

After six changes you will not remember which was which. A short log fixes that.

## What to write

- **Version number.**
- **What you changed.**
- **How many of ten maps it cleared.**

> v1: light hull, steering only. 2 of 10.
> v2: armored hull. 8 of 10.

## Give it to the assistant

Pasting the log gives your assistant the history it cannot otherwise see, and it stops it suggesting something you already tried.

## Keep it short

A line per version is enough.${TRY("Change Log", "Keep a log as you go. ")}`,
  },
  {
    title: "Give it the evidence", slug: "give-it-the-evidence", duration_minutes: 12,
    description: "Paste the debrief with your question.",
    content: `## An assistant cannot watch the replay

It only knows what you tell it. The debrief gives you facts: how the run ended, the time, the events. Put those in your message.

## A good message

> Version 2 fell into a pit in 7 of 10 runs. It has a ground scanner but the program never reads it. What is the smallest change?

## Not enough

"It still does not work."

## Numbers beat adjectives

"Seven of ten fell into a pit" tells it more than "it keeps falling."${TRY("Evidence Pack", "The robot has a ground scanner. ")}`,
  },
  {
    title: "Ask why, not just fix", slug: "ask-why-not-just-fix", duration_minutes: 12,
    description: "Causes before cures.",
    content: `## A fix without a cause is a guess

"Fix it" invites a change. "Why is it losing?" invites an explanation you can check.

## A two-step habit

1. Ask what is causing the losses, and what evidence would confirm it.
2. Check that evidence in the debrief.
3. Only then ask for a change.

## More than one cause

Here there are two hazards, and each does damage in its own way. Ask which loses more runs. Fix the bigger first.${TRY("Root Cause", "There is water and a crusher. ")}`,
  },
  {
    title: "Know when you are stuck", slug: "know-when-you-are-stuck", duration_minutes: 12,
    description: "Spotting a loop that is going nowhere.",
    content: `## Signs you are stuck

- The result stays about the same after several changes.
- You keep tweaking the same number.
- The assistant keeps offering the same idea in different words.

## What stuck means

Often it means you are tuning the wrong thing. No steering number will save a robot that does not know there is a hole in front of it.

## Step back

Ask: "What is the robot **unable to do** that these runs need?" A missing ability is a different problem from a poorly set number.${TRY("Going Nowhere", "Changing numbers will not fix this one. ")}`,
  },
  {
    title: "Go back to what worked", slug: "go-back-to-what-worked", duration_minutes: 12,
    description: "Reverting on purpose.",
    content: `## Progress can go backwards

Sometimes a change makes things worse. The log tells you which version was best. Go back to it, and then change something else.

## Do not defend the latest version

It is easy to keep patching the newest version because it took the most effort. The evidence is the only thing that matters.

## A useful question

"Compare version 2 and version 3. What is different, and which difference could explain the drop?"${TRY("Undo", "Version 3 is worse than version 2. ")}`,
  },
  {
    title: "Try a different approach", slug: "try-a-different-approach", duration_minutes: 12,
    description: "Restart the design instead of patching.",
    content: `## When patches stop helping

A robot with many small fixes can become tangled. Sometimes the fastest route is a fresh design that includes everything you have learned.

## Use what you learned

You now know which hazards hurt and which abilities the robot needs. Write those as a short list, then ask for a new design from scratch.

## Test it like any other

A fresh start is still just version 1. Run ten maps and log it.${TRY("Fresh Start", "A sweeper and two pits ask for more than one fix. ")}`,
  },
  {
    title: "Measure progress", slug: "measure-progress", duration_minutes: 12,
    description: "Score and clears as signals.",
    content: `## Pick the number that matters

Clears out of ten is the most honest. The average score and the causes of failure add detail.

## Small gains are noisy

With only ten maps, a difference of one is hard to trust. A big jump is real; a wobble is not.

## Perfect is not the goal

Some missions are hard enough that six of ten is a very good result. Aim to beat your own best, and know when the next gain would cost more than it is worth.${TRY("Beat Your Best", "Everything is on one course and the target is lower. ")}`,
  },
  {
    title: "Finish the job", slug: "finish-the-job", duration_minutes: 12,
    description: "Knowing when it is good enough.",
    content: `## Good enough is a decision

Stopping is part of engineering. Set the target at the start ("eight of ten"), and when you meet it, stop.

## Before you stop

- Check on fresh maps, not the ones you tuned on.
- Save the robot to the library with a note.
- Write down what worked, for next time.

## Looking back

Compare your first log line with your last. That gap is what the loop produced.${TRY("Crusher Corridor", "This is an original mission. No robot is supplied: use everything from this course. ")}`,
  },
];
