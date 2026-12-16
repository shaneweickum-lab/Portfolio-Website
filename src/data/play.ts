// Play & Learn: beginner activities that teach prompting and chatting with an LLM through games people already enjoy.
// All wording is original. Games are named only to say what to do in them; nothing here depends on a game version,
// and nothing claims an AI knows a game perfectly (it can be wrong, which is part of the lesson).

export interface PlayActivity {
  slug: string;
  order: number;
  title: string;
  game: string;
  level: "Start here" | "Beginner" | "Next step";
  minutes: number;
  summary: string;
  skills: string[];
  /** Pattern Library slugs this activity practises. */
  patterns: string[];
  goal: string;
  steps: string[];
  tryThese: string[];
  notice: string;
  stretch: string;
}

export const PLAY_ACTIVITIES: PlayActivity[] = [
  {
    slug: "your-first-conversation", order: 1, title: "Your first conversation", game: "Any game you already love", level: "Start here", minutes: 15,
    summary: "Chat with an LLM about a game you know well, and learn what makes an answer good or bad.",
    skills: ["Asking clearly", "Giving context", "Spotting a weak answer"],
    patterns: ["role-and-task"],
    goal: "Have one real back-and-forth conversation and tell a good answer from a vague one.",
    steps: [
      "Pick a game you know well enough to judge the answers. Knowing the topic is what lets you catch mistakes.",
      "Ask a broad question first, such as 'How do I get better at this game?', and read the answer.",
      "Ask the same thing again with context: what you play, how long you have played, and what keeps going wrong.",
      "Compare the two answers side by side. Which one could you act on today?",
    ],
    tryThese: [
      "I play [game]. Explain the basics of [one part you find tricky] as if I am brand new.",
      "I have played [game] for about [time] and I keep struggling with [problem]. What should I practise first?",
      "That was too general. Give me three specific things to try this week, in order.",
    ],
    notice: "The more you tell it, the more useful it gets. A short, specific question beats a long, vague one.",
    stretch: "Ask it to list what it is unsure about. Notice how it answers, and whether you agree.",
  },
  {
    slug: "rocket-coach", order: 2, title: "Rocket coach", game: "Kerbal Space Program", level: "Beginner", minutes: 30,
    summary: "Use an LLM as a patient rocket-science coach while you build and fly in Kerbal Space Program.",
    skills: ["Explaining a problem", "Following up", "Turning advice into a test"],
    patterns: ["role-and-task", "step-by-step"],
    goal: "Reach a stable orbit, using the AI to explain ideas and plan, while you do the flying.",
    steps: [
      "Before you launch, ask for plain-English explanations of staging, thrust-to-weight ratio and delta-v. Ask for one analogy each.",
      "Describe the rocket you built (stages, engines, fuel) and ask what could go wrong on the way up.",
      "Launch it. Write down what actually happened in a couple of lines.",
      "Come back and describe the result honestly. Ask for the most likely cause and one change to test.",
      "Change one thing only, fly again, and repeat. The loop is the lesson.",
    ],
    tryThese: [
      "You are a patient rocket-science coach. Explain staging to me with one everyday analogy, then one question to check I understood.",
      "Here is my rocket: [describe stages, engines, fuel]. Walk through what could go wrong from launch to orbit, step by step.",
      "It tumbled at about [height] and the first stage ran out early. What is the most likely cause, and what one change should I test next?",
    ],
    notice: "The AI gives you ideas to test; the game gives you the truth. When they disagree, the game wins.",
    stretch: "Ask it to explain its advice in numbers, then check the arithmetic yourself.",
  },
  {
    slug: "mission-debrief", order: 3, title: "Mission debrief", game: "Kerbal Space Program", level: "Beginner", minutes: 25,
    summary: "Turn a crash into a checklist by giving an LLM your notes and asking for structure.",
    skills: ["Giving it your own material", "Asking for a format", "Reviewing its work"],
    patterns: ["rewrite-for-audience", "check-your-work"],
    goal: "Write a one-page debrief of a failed mission and a checklist for the next attempt.",
    steps: [
      "Jot rough notes on a mission that went wrong: what you planned, what you did, what happened. Messy is fine.",
      "Paste the notes and ask for a short debrief with three headings: what went well, what failed, what to change.",
      "Ask for a pre-launch checklist of five items based on your own mistakes.",
      "Ask it to review its own checklist for anything that does not follow from your notes.",
    ],
    tryThese: [
      "Here are my notes from a failed mission: [notes]. Write a debrief with three headings: what went well, what failed, what to change.",
      "Turn that into a five-item pre-launch checklist I can read in under a minute.",
      "Review your checklist. Is anything in it not supported by my notes? List it, and do not rewrite the checklist.",
    ],
    notice: "AI is good at shaping your material and tempted to add things you never said. Checking it against your notes keeps it honest.",
    stretch: "Keep the checklist and use it on your next three launches. Edit it as you learn.",
  },
  {
    slug: "game-master", order: 4, title: "The game master", game: "A text adventure you make up", level: "Beginner", minutes: 30,
    summary: "Ask an LLM to run a text adventure by your rules, and learn how rules, memory and drift work.",
    skills: ["Setting rules", "Keeping state", "Noticing when it forgets"],
    patterns: ["role-and-task", "think-in-pieces"],
    goal: "Play a short adventure where the AI keeps your rules, and learn what to do when it stops.",
    steps: [
      "Set the scene: the setting, the tone and three firm rules (for example: always show my health, never decide for me, keep replies short).",
      "Play five or six turns. Keep your own list of health, items and place so you can check it.",
      "Look for drift: does it forget an item, change a rule or invent an exit? Note exactly when.",
      "Fix it by restating the rules and a short summary of the current state, then keep playing.",
    ],
    tryThese: [
      "Be the game master of a short fantasy adventure. Rules: always show my health and items at the end of each reply, never act for me, keep each reply under 80 words. Begin.",
      "Before we continue, summarise the current state: where I am, my health and my items.",
      "You forgot my lantern. Here is the state: [paste]. Continue from here and follow the original rules.",
    ],
    notice: "Long chats can slip. Restating the rules and the current state is a normal, useful habit, not a failure.",
    stretch: "Ask it to design a fair challenge that needs the lantern, then check it did not break its own rules.",
  },
  {
    slug: "twenty-questions", order: 5, title: "Twenty questions, both ways", game: "Twenty Questions", level: "Beginner", minutes: 15,
    summary: "Play twenty questions twice: you ask, then it asks. Learn how good questions narrow things down.",
    skills: ["Asking good questions", "Letting the AI interview you", "Narrowing a problem"],
    patterns: ["ask-me-questions"],
    goal: "Find a hidden answer in twenty questions or fewer, then reverse the roles.",
    steps: [
      "Round one: think of something and let the AI ask yes or no questions. Notice which of its questions cut the options the most.",
      "Round two: the AI thinks of something and you ask. Try to ask questions that split the possibilities in half.",
      "Switch to real life. Pick a decision you are unsure about and ask the AI to interview you with five questions before it advises.",
    ],
    tryThese: [
      "Let us play twenty questions. I am thinking of something. Ask me yes or no questions, one at a time.",
      "Now you think of a famous game character and I will ask the questions. Do not tell me until I guess or give up.",
      "Help me decide [decision]. Before you answer, ask me up to five questions, one at a time.",
    ],
    notice: "The best questions rule out the most possibilities. That is also how you get better answers from an AI.",
    stretch: "Ask it to explain which of your questions were most useful and why.",
  },
  {
    slug: "check-the-coach", order: 6, title: "Check the coach", game: "Chess, sudoku or any puzzle game", level: "Next step", minutes: 25,
    summary: "Ask an LLM for puzzle help, then check its work. Learn where AI is confidently wrong.",
    skills: ["Verifying", "Not trusting a confident tone", "Catching mistakes"],
    patterns: ["check-your-work", "step-by-step"],
    goal: "Find at least one mistake in an AI's puzzle advice, and learn how to check any answer.",
    steps: [
      "Set up a puzzle you can verify yourself, such as a chess position, a sudoku or a logic puzzle.",
      "Describe it carefully and ask the AI to solve it, showing each step.",
      "Check every step against the real board or grid. Mark where it is right, and where it is not.",
      "Tell it exactly where it went wrong and ask it to try again. Did it really fix it, or only sound better?",
    ],
    tryThese: [
      "Here is my puzzle: [describe it exactly]. Solve it step by step and show your reasoning.",
      "Step [number] is wrong because [reason]. Redo the solution from that step.",
      "List which parts of your answer I should double-check myself, and how.",
    ],
    notice: "Puzzles and board positions are exactly where an LLM can slip and still sound sure. Checking is a skill you can practise here safely.",
    stretch: "Use a dedicated puzzle solver or the game's own rules to confirm the answer, and compare.",
  },
  {
    slug: "factory-planner", order: 7, title: "The factory planner", game: "A factory-building game, such as Factorio", level: "Next step", minutes: 30,
    summary: "Plan a production line with an LLM and check its numbers in the game.",
    skills: ["Giving numbers", "Breaking a big job into steps", "Testing a plan"],
    patterns: ["think-in-pieces", "options-and-tradeoffs"],
    goal: "Turn a goal into a small plan, build the first step, and adjust from what you see.",
    steps: [
      "Write your goal and what you have so far in the game. Be specific about quantities.",
      "Ask the AI for a plan in small steps without building details yet. Pick the first step.",
      "Build that step in the game and note what the real numbers are.",
      "Tell the AI what actually happened and ask it to adjust the plan. Repeat for the next step.",
    ],
    tryThese: [
      "I want to automate [item]. I have [resources]. Give me a plan in small steps, and do not go into build details yet.",
      "Compare two ways to start: [option A] and [option B]. Give the trade-offs in a small table.",
      "In the game I got [real result]. Your estimate was [estimate]. What might explain the difference, and how should the plan change?",
    ],
    notice: "Plans are guesses until you test them. Feeding real results back is how a chat becomes useful.",
    stretch: "Ask it to write the plan as a checklist you can tick off as you build.",
  },
];

export const getActivity = (slug: string) => PLAY_ACTIVITIES.find((a) => a.slug === slug) ?? null;
