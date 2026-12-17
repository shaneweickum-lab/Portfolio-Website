/**
 * Course 1 of the Proving Ground curriculum: First Words, Talking to an LLM. DRAFT for the author to edit.
 * Lesson N pairs with guided challenge N (src/game/proving-ground/curriculum/outline.ts). Seeded, UNPUBLISHED by default, by
 * scripts/seed-first-words.mjs. Content policy as the other tech courses: durable habits only, no product or model names,
 * prices or benchmarks. The Proving Ground has no built-in AI: the learner pastes between it and whatever assistant they use.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const FIRST_WORDS_COURSE: CourseSeed & { wing: "tech" } = {
  title: "First Words: Talking to an AI Assistant",
  slug: "first-words",
  description:
    "Ten short lessons on how to talk to an AI assistant, each with a hands-on robot challenge in the Proving Ground. You learn by asking, pasting, running, reading what happened and asking again. Ten more practice challenges are waiting at the end.",
  level: "beginner",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}Win it, or get as far as you can and note what went wrong: that note is useful in the next lesson.`;

export const FIRST_WORDS_LESSONS: LessonSeed[] = [
  {
    title: "Meet the chat box", slug: "meet-the-chat-box", duration_minutes: 12,
    description: "What an AI assistant is, what it is good for here, and how the Proving Ground works.",
    content: `## A helpful stranger who types very fast

An AI assistant is a program you talk to in ordinary language. You type a request and it writes a reply. It does not see your screen, your robot or the game unless **you** put that information into the message. That one fact explains most of what goes wrong for beginners, and most of this course.

## How the Proving Ground works

You build a small robot from parts and give it a short program that decides what it does. You then launch it onto a map and watch. The game has **no AI built in**. Instead you use your own assistant in another tab: you copy text from the game, paste it into the chat, and paste the reply back into the game. You are the messenger, and also the person in charge.

The game gives you a button called **Copy the rules for my AI**. It holds the general rules of the game and how a robot is written down. It never describes the specific mission, so you will add that in your own words.

## The loop you will use all course

1. Read the mission briefing.
2. Copy the rules into the chat, then say what you want.
3. Paste the reply into the game and launch.
4. Look at what happened.
5. Go back to the chat and say what happened.

You do not need to understand every line the assistant writes yet. You will learn that gradually.${TRY("Hello, Robot", "The beacon is straight ahead, so this is a gentle first run. ")}`,
  },
  {
    title: "Say what you want", slug: "say-what-you-want", duration_minutes: 12,
    description: "One clear goal per message, stated plainly.",
    content: `## Start with the outcome

The most useful habit is to say the **result** you want, not the steps. Compare:

- "Do something with the robot."
- "Write a program that drives my robot straight ahead at full speed until it reaches the beacon."

The second tells the assistant what success looks like. The first leaves it to guess, and a guess is often a long reply that does not fit.

## One goal at a time

If you ask for three things at once, you often get a muddle. Ask for the first thing, check it, then ask for the next.

## Words that help

- **Say what it is for.** "For a game where a robot must reach a beacon."
- **Say how fast or how careful.** "As fast as possible." "Without hitting anything."
- **Say what you already have.** "My robot has wheels and a basic computer."

## A small test

Before you send a message, ask yourself: *could a friendly stranger do this without asking me anything?* If not, add the missing fact.${TRY("Straight Line", "This time the clock is short, so your message needs to ask for speed. ")}`,
  },
  {
    title: "Ask it to explain itself", slug: "ask-it-to-explain-itself", duration_minutes: 12,
    description: "Use 'what does this do?' to understand the code you are given.",
    content: `## You do not have to read code to ask about it

When the assistant gives you a program, you can paste it back and ask: **"Explain this line by line, in plain words."** It will tell you what each part is meant to do. This is one of the best uses of an assistant for a beginner.

## Why it matters here

In this challenge the beacon is off to one side. A good program has to turn toward it. If you ask the assistant to explain its own program, you will see the line that works out which way to turn. Then you can ask: *"What would change if I wanted it to turn more gently?"*

## A caution, plainly

An explanation can sound sure and still be wrong. Treat it as a good first guess. The real test is the next step: run it and see.

## Questions worth keeping

- "What does this part do?"
- "What would happen if I removed this line?"
- "Which line decides when to turn?"${TRY("Turn Left", "Ask your assistant to explain the turning line before you launch. ")}`,
  },
  {
    title: "Copy, paste, run", slug: "copy-paste-run", duration_minutes: 12,
    description: "The full loop, done carefully: prompt, paste, launch.",
    content: `## The loop in detail

Lesson 1 gave you the loop. Now do it carefully.

1. **Copy the rules** from the mission screen and paste them into a fresh chat.
2. **Describe the mission in your own words.** The game does not give the assistant the map. You say what is in the briefing: "a few boulders, the goal is on the far side."
3. **Ask for a robot in the game's format**, and say you will paste it straight in.
4. **Paste the reply** into the Laboratory and launch. If the game reports an error, copy the error and give it back to the assistant.

## Errors are normal

The game checks the program before it runs and tells you the line that is wrong. Pasting that message back is often enough: "The game said: line 4, unknown name. Please fix it."

## Keep the chat

Use the same chat for the whole mission, so the assistant remembers what you tried.${TRY("Round the Rock", "There are boulders in the way, so describe them in your message. ")}`,
  },
  {
    title: "Read the result", slug: "read-the-result", duration_minutes: 12,
    description: "Find out what actually happened, in the debrief.",
    content: `## The game is the judge

After a run, the **Debrief** tells you what happened: whether the robot reached the goal, how it ended, the score and a log of events. This is information the assistant does not have. It is the most important thing you can bring back to the chat.

## What to look for

- **Did it win?** If not, what ended the run: a pit, damage, a flat battery, the clock?
- **When?** An event near the start points to a different problem than one near the end.
- **What was slow?** Water, for example, slows a robot down.

## Tell the assistant

"The robot slowed down in the water and ran out of time at 70 seconds" is far more useful than "it did not work."${TRY("Wet Feet", "A tide channel crosses the field. After your run, read the debrief before you write to your assistant. ")}`,
  },
  {
    title: "Say what went wrong", slug: "say-what-went-wrong", duration_minutes: 12,
    description: "Describe a failure in plain, specific words.",
    content: `## Failure is information

When a run fails, resist "that did not work." Give three things: **what you expected, what happened, and when.**

> "I expected the robot to go around the hole. It drove straight into a pit about ten seconds in."

## Add what you know

If you can see it in the replay, say so: "It never turned, even when it was close." If you cannot tell, say that too. Honest uncertainty helps more than a confident guess.

## Ask for a cause first

Often it helps to ask: *"What do you think went wrong, and what would you change?"* before asking for a new program. You get to judge the idea before any code changes.

## A pit you cannot see

In this challenge, the pit is invisible until the robot senses the ground. Mention that in your message. The assistant does not know it unless you tell it.${TRY("Pit Stop")}`,
  },
  {
    title: "Ask again, differently", slug: "ask-again-differently", duration_minutes: 12,
    description: "When an answer misses, reword rather than repeat.",
    content: `## The same words get the same kind of answer

If a reply does not help, sending the same message again rarely does. Change something:

- **Add a missing fact.** "The boulders are close together."
- **Narrow the request.** "Only change how it turns, nothing else."
- **Say it another way.** "Pretend I am new to this and explain."
- **Ask for an alternative.** "Give me a different approach."

## Start fresh when the chat has gone sideways

A long chat that is full of failed attempts can confuse both of you. Starting a new chat with a short summary often works better.

## Judge, do not just accept

You are allowed to say "no, that is not what I meant." The assistant will adjust.${TRY("Narrow Gap", "The gaps are narrow. If your first attempt bumps into things, reword your request instead of repeating it. ")}`,
  },
  {
    title: "Keep it short", slug: "keep-it-short", duration_minutes: 10,
    description: "Short, focused messages usually beat long ones.",
    content: `## Long is not clearer

It is tempting to paste in everything. But a message with ten requests gets ten half-answers. Short messages, one at a time, are easier for you to check.

## A good size

Three or four sentences is plenty for most requests: the goal, the key fact, one limit.

## Cut these

- Apologies and filler.
- Facts that do not change the answer.
- Two requests that could be sent separately.

## Keep these

- The result you want.
- What you tried and what happened.
- Any hard limit, such as a budget.${TRY("Mind the Edge", "There is a pit and boulders. Describe both in one short, clear message. ")}`,
  },
  {
    title: "Save what worked", slug: "save-what-worked", duration_minutes: 10,
    description: "Keep a good answer so you can use it again.",
    content: `## Do not lose a winner

When a robot does well, **save it.** The Proving Ground has a library where you can keep designs, and you can also copy the text of the robot into your own notes.

## Keep the prompt too

Save the message that produced it. Next time, you can start from something that worked and change one thing.

## Label it

A short note helps later: "Steers to the beacon, slows near rocks. Wins most tide maps."

## Compare, do not assume

A saved design may win this map and lose the next, because every launch generates a new map. Test it more than once before you call it good.${TRY("Tidal Crossing", "This is a harder, original mission. Save your best attempt to the library afterwards. ")}`,
  },
  {
    title: "Your first clear run", slug: "your-first-clear-run", duration_minutes: 12,
    description: "Bring every habit together in one challenge.",
    content: `## What you now have

- **Start with the result you want.**
- **Give the facts the assistant cannot see.**
- **Ask for explanations.**
- **Bring back what actually happened.**
- **Reword, do not repeat.**
- **Keep it short.**
- **Save what works.**

## A checklist for the last challenge

1. Copy the rules into a fresh chat.
2. Describe the mission in a few sentences.
3. Paste, launch, read the debrief.
4. Describe the failure: expected, happened, when.
5. Change one thing and try again.

## After this course

Ten more challenges wait in the Proving Ground. Nothing in them is taught here. They use what you practised, with different hazards and tighter budgets.${TRY("Beacon at Dusk", "It combines boulders, a pit and a tide channel. ")}`,
  },
];
