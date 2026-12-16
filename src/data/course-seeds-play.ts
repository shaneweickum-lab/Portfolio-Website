/**
 * The Technology classroom's second course: Prompting by Playing. Each lesson is one Play & Learn activity
 * (src/data/play.ts) laid out as a lesson, plus a closing lesson that gathers the habits. Seeded by
 * scripts/seed-play-course.mjs (idempotent by slug). Same content policy as AI Foundations: durable skills,
 * no product claims that go stale, and honest about where AI gets things wrong.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";
import { PLAY_ACTIVITIES, type PlayActivity } from "./play";
import { PATTERNS } from "./patterns";

export const PLAY_COURSE: CourseSeed & { wing: "tech" } = {
  title: "Prompting by Playing: Learn to Chat with an LLM Through Games",
  slug: "prompting-by-playing",
  description:
    "A hands-on beginner course that teaches prompting and conversation with an LLM through games you already enjoy, like Kerbal Space Program, text adventures, puzzles and factory builders. Short, practical and honest about where AI gets things wrong.",
  level: "beginner",
  duration_weeks: 2,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const list = (items: string[]) => items.map((s) => `- ${s}`).join("\n");
const steps = (items: string[]) => items.map((s, i) => `${i + 1}. ${s}`).join("\n");
const quotes = (items: string[]) => items.map((s) => `> ${s}`).join("\n>\n");

function lessonFor(a: PlayActivity): LessonSeed {
  return {
    title: `${a.order}. ${a.title}`,
    slug: a.slug,
    description: a.summary,
    duration_minutes: a.minutes,
    content: `## ${a.title}

*Game: ${a.game}. About ${a.minutes} minutes.*

${a.summary}

## Your goal

${a.goal}

## What you will practise

${list(a.skills)}

## Steps

${steps(a.steps)}

## Prompts to try

Swap anything in [brackets] for your own details, and make them your own.

${quotes(a.tryThese)}

## What to notice

${a.notice}

## Stretch it

${a.stretch}

## Keep what you learn

Save your best prompt in the **Prompt Lab** and note what you learned in your **Build log**. Games change and AI makes mistakes, so treat every answer as something to test, and never share passwords or account details in a chat.
`,
  };
}

const WRAP: LessonSeed = {
  title: "Your prompting toolkit",
  slug: "your-prompting-toolkit",
  description: "Gather the habits from every game into a small toolkit you can use anywhere.",
  duration_minutes: 15,
  content: `## What the games had in common

Every activity in this course taught the same few habits, whatever the game:

- **Say who, what and why.** Context turns a vague answer into a useful one.
- **Work in small steps.** Test one change at a time, as you did with rockets and factories.
- **Feed real results back.** The AI proposes, the world tests. When they disagree, the world wins.
- **Ask it to ask you.** Good questions beat long prompts.
- **Check its work.** A confident tone is not evidence.
- **Restate the rules.** Long chats drift, so remind it of the rules and the current state.

## The patterns you practised

${PATTERNS.filter((p) => PLAY_ACTIVITIES.some((a) => a.patterns.includes(p.slug))).map((p) => `- **${p.name}.** ${p.summary}`).join("\n")}

The full set lives in the **Pattern Library**, and every one can be opened as a starter in the Prompt Lab.

## Your next step

Pick something you do every week, a task at work or a hobby, and run one of these habits on it for a week. Log what changed in your Build log. That is how a skill sticks.

> The goal was never to memorise prompts. It was to get comfortable thinking out loud with a tool that can be wrong, and to know how to check it.
`,
};

export const PLAY_LESSONS: LessonSeed[] = [...PLAY_ACTIVITIES.map(lessonFor), WRAP];
