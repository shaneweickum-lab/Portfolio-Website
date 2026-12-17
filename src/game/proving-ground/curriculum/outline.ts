/**
 * The Proving Ground curriculum OUTLINE: 10 courses, each with 10 taught lessons, each lesson paired with one guided
 * challenge, plus 10 practice challenges that are NOT taught. This file is a plan expressed as data. Nothing here is
 * playable yet: every challenge has status "planned" until it is built, calibrated and proved solvable (see
 * docs/curriculum-plan.md). Lesson prose is not written yet either; titles and goals are drafts for the author to edit.
 *
 * The thread through all ten courses: the learner works WITH an LLM (copy-and-paste; the site has no built-in model).
 * Course 1 is "how do I talk to it at all"; course 10 is "I direct it like an engineer and I own the decisions".
 */
export type Tier = "beginner" | "intermediate" | "advanced" | "expert";
export type ChallengeStatus = "planned" | "built" | "calibrated";

/** One taught lesson and the guided challenge that practises exactly that lesson. */
export interface Step { lesson: string; skill: string; challenge: string; status: ChallengeStatus; mission?: string }
export interface Practice { name: string; status: ChallengeStatus; mission?: string }
export interface CourseOutline {
  n: number; slug: string; title: string; tier: Tier;
  /** What the learner can do with an LLM after this course that they could not before. */
  outcome: string;
  steps: Step[];
  /** Ten challenges that are not taught anywhere in the lessons: they combine and stretch the course's skills. */
  practice: Practice[];
}

const s = (lesson: string, skill: string, challenge: string, mission?: string): Step =>
  ({ lesson, skill, challenge, status: mission ? "built" : "planned", mission });

const pr = (name: string, mission?: string): Practice => ({ name, status: mission ? "built" : "planned", mission });

export const COURSES: CourseOutline[] = [
  {
    n: 1, slug: "first-words", title: "First Words: Talking to an LLM", tier: "beginner",
    outcome: "Ask an LLM for something, read what comes back, and get a first robot driving.",
    steps: [
      s("Meet the chat box", "Typing a request and reading a reply", "Hello, Robot", "c1-hello-robot"),
      s("Say what you want", "One clear goal per message", "Straight Line", "c1-straight-line"),
      s("Ask it to explain itself", "'What does this do?' as a habit", "Turn Left", "c1-turn-left"),
      s("Copy, paste, run", "The loop: prompt, paste, launch", "Round the Rock", "c1-round-the-rock"),
      s("Read the result", "Finding what happened in the debrief", "Wet Feet", "c1-wet-feet"),
      s("Say what went wrong", "Describing a failure in plain words", "Pit Stop", "c1-pit-stop"),
      s("Ask again, differently", "Rewording instead of repeating", "Narrow Gap", "c1-narrow-gap"),
      s("Keep it short", "Short messages beat long ones", "Mind the Edge", "c1-mind-the-edge"),
      s("Save what worked", "Copying a good answer back for later", "Tidal Crossing", "tidal-crossing"),
      s("Your first clear run", "Putting the whole loop together", "Beacon at Dusk", "c1-beacon-at-dusk"),
    ],
    practice: [pr("Wide Open", "c1p-wide-open"), pr("Two Rocks", "c1p-two-rocks"), pr("Slow and Steady", "c1p-slow-and-steady"), pr("Puddle Hop", "c1p-puddle-hop"), pr("Dead End", "c1p-dead-end"), pr("Long Way Round", "c1p-long-way-round"), pr("Quiet Field", "c1p-quiet-field"), pr("Tight Start", "c1p-tight-start"), pr("Edge Walker", "c1p-edge-walker"), pr("First Flood", "c1p-first-flood")],
  },
  {
    n: 2, slug: "clear-instructions", title: "Clear Instructions", tier: "beginner",
    outcome: "Write prompts with a goal, limits and facts, so the answer fits the first time more often.",
    steps: [
      s("Goal, then details", "Lead with the outcome", "Fetch the Beacon", "c2-fetch-the-beacon"),
      s("Give it the facts", "Paste the briefing and the part list", "Budgeted Build", "c2-budgeted-build"),
      s("Name the limits", "Cost, mass and time as constraints", "Light Load", "c2-light-load"),
      s("Show an example", "A sample beats a description", "Copy This Shape", "c2-copy-this-shape"),
      s("Ask for a format", "Request output you can paste directly", "Exact Format", "c2-exact-format"),
      s("Say what NOT to do", "Negative constraints", "No Shortcuts", "c2-no-shortcuts"),
      s("Ask for options", "Two or three designs to compare", "Pick a Winner", "c2-pick-a-winner"),
      s("Give it a role", "When a role helps and when it does not", "Mission Engineer", "c2-mission-engineer"),
      s("Break big asks up", "One step per message", "Two-Step Crossing", "c2-two-step-crossing"),
      s("A prompt you can reuse", "Turning a good prompt into a template", "Shifting Vault", "shifting-vault"),
    ],
    practice: [pr("Cheap Crossing", "c2p-cheap-crossing"), pr("Featherweight", "c2p-featherweight"), pr("Brick Budget", "c2p-brick-budget"), pr("Hidden Tide", "c2p-hidden-tide"), pr("Sloppy Spec", "c2p-sloppy-spec"), pr("Tight Gate", "c2p-tight-gate"), pr("One Shot", "c2p-one-shot"), pr("Overstuffed Brief", "c2p-overstuffed-brief"), pr("Minimal Words", "c2p-minimal-words"), pr("Spec Swap", "c2p-spec-swap")],
  },
  {
    n: 3, slug: "reading-the-machine", title: "Reading the Machine", tier: "beginner",
    outcome: "Check what an LLM tells you against what actually happened, and spot confident mistakes.",
    steps: [
      s("It can be wrong", "Fluent is not the same as correct", "Plausible Nonsense", "c3-plausible-nonsense"),
      s("Check against the run", "The debrief is the judge", "Trust the Replay", "c3-trust-the-replay"),
      s("Spot a made-up part", "Parts that do not exist", "Phantom Sensor", "c3-phantom-sensor"),
      s("Check the numbers", "Add up cost and mass yourself", "Count the Cost", "c3-count-the-cost"),
      s("Ask how it knows", "Asking for reasons, not just answers", "Show Your Work", "c3-show-your-work"),
      s("Make it find its own bug", "Self-review prompts and their limits", "Second Look", "c3-second-look"),
      s("Read a program line by line", "Following simple code", "Line by Line", "c3-line-by-line"),
      s("Compare two answers", "Same ask twice, different results", "Two Answers", "c3-two-answers"),
      s("When to stop trusting", "Knowing when to check yourself", "Gauntlet", "gauntlet"),
      s("A checking habit", "A short checklist before every launch", "Pre-Flight", "c3-pre-flight"),
    ],
    practice: [pr("Wrong Turn", "c3p-wrong-turn"), pr("Quiet Bug", "c3p-quiet-bug"), pr("Off by Ten", "c3p-off-by-ten"), pr("Sensor Mix-up", "c3p-sensor-mix-up"), pr("Sure but Wrong", "c3p-sure-but-wrong"), pr("Dead Code", "c3p-dead-code"), pr("Budget Lie", "c3p-budget-lie"), pr("Silent Failure", "c3p-silent-failure"), pr("Misread Brief", "c3p-misread-brief"), pr("Second Opinion", "c3p-second-opinion")],
  },
  {
    n: 4, slug: "the-iteration-loop", title: "The Iteration Loop", tier: "intermediate",
    outcome: "Improve a design with one change at a time, using evidence from each run.",
    steps: [
      s("Run, look, change", "The loop as a method", "Rolling Thunder", "rolling-thunder"),
      s("One change at a time", "Why changing five things hides the cause", "Single Variable"),
      s("Write down what changed", "A change log you hand to the LLM", "Change Log"),
      s("Give it the evidence", "Pasting the debrief with your question", "Evidence Pack"),
      s("Ask why, not just fix", "Causes before cures", "Root Cause"),
      s("Know when you are stuck", "Spotting a loop going nowhere", "Going Nowhere"),
      s("Go back to what worked", "Reverting on purpose", "Undo"),
      s("Try a different approach", "Restarting the design, not patching", "Fresh Start"),
      s("Measure progress", "Score and time as signals", "Beat Your Best"),
      s("Finish the job", "Knowing when it is good enough", "Crusher Corridor", "crusher-corridor"),
    ],
    practice: [pr("Slow Drift"), pr("Wobble"), pr("Stuck Robot"), pr("Chasing Ghosts"), pr("Plateau"), pr("Regression"), pr("Lucky Run"), pr("Half Fixed"), pr("Patchwork"), pr("Clean Rebuild")],
  },
  {
    n: 5, slug: "sensing-the-world", title: "Sensing the World", tier: "intermediate",
    outcome: "Direct an LLM to write robot logic that reacts to what the robot can sense, including when the map is hidden.",
    steps: [
      s("Why sensors", "Open loop versus feedback", "Gale Ridge", "gale-ridge"),
      s("Distance sensing", "If something is close, turn", "Rangefinder"),
      s("Finding the goal", "Steering toward a signal", "Follow the Beacon"),
      s("Remembering", "Using memory in a program", "Memory Lane"),
      s("Noisy sensors", "Why readings jitter", "Static"),
      s("Several sensors at once", "Combining readings", "Two Eyes"),
      s("Describe a behaviour", "Telling the LLM a rule, not a program", "Rule of Thumb"),
      s("Blind Mode", "Working without seeing the map", "Blind Crossing"),
      s("Cycle budgets", "Cheap computers and short programs", "Tiny Brain"),
      s("Reactive and stable", "Avoiding twitchy control", "Steady Hands"),
    ],
    practice: [pr("Fog Bank"), pr("Mirror Maze"), pr("Loose Wire"), pr("Echo"), pr("Narrow Sight"), pr("Slow Reflex"), pr("Lost and Found"), pr("Wrong Sensor"), pr("Dark Hall"), pr("Sweeper Hall")],
  },
  {
    n: 6, slug: "trade-offs", title: "Budgets and Trade-offs", tier: "intermediate",
    outcome: "Compare designs on cost, weight, power and risk, and defend a choice to your LLM and yourself.",
    steps: [
      s("Everything costs", "Cost, mass and battery together", "Skyline Run", "skyline-run"),
      s("Heavier, tougher, slower", "Hull choices", "Heavy or Light"),
      s("Power and range", "Battery against speed", "Last Drop"),
      s("Motors and wheels", "Drive and motor pairings", "Right Tool"),
      s("The cheapest that works", "Minimum viable design", "Penny Pincher"),
      s("Spend where it matters", "Putting the budget on the weak point", "Weak Link"),
      s("Ask for trade-offs", "Prompting for pros and cons", "Pros and Cons"),
      s("Decide and defend", "Writing down why", "Decision Record"),
      s("Optimise one number", "Tuning for score or for time", "Fast and Cheap"),
      s("When to pay more", "Cost of failure versus cost of parts", "Vault Run", "vault-run"),
    ],
    practice: [pr("Shoestring"), pr("Overbuilt"), pr("Fuel Gauge"), pr("Heavy Haul"), pr("Balanced Act"), pr("Cheap Seats"), pr("Overkill"), pr("Two Budgets"), pr("Quick Win"), pr("Value Run")],
  },
  {
    n: 7, slug: "robust-design", title: "Designs That Survive", tier: "advanced",
    outcome: "Test a design across many layouts, find the failure modes, and ask an LLM to harden rather than tune.",
    steps: [
      s("One lucky run", "Why a single win proves little", "Field Test"),
      s("Many maps", "Testing across seeds", "Five Maps"),
      s("Failure modes", "List how it can fail", "Failure List"),
      s("Margins", "Safety margins on speed and power", "Safe Margin"),
      s("Hazards by kind", "Pits, floods, belts, drones, crushers", "Hazard Mix"),
      s("Edge cases", "Worst-case start positions", "Worst Start"),
      s("Harden, do not tune", "Fix the cause across maps", "Harden It"),
      s("Test plan", "Writing a short test plan with the LLM", "Test Plan"),
      s("Certify", "Passing a certification trial", "Field Certificate"),
      s("Transfer", "A design that carries between missions", "Proving Finals", "proving-finals"),
    ],
    practice: [pr("Odd Seeds"), pr("Bad Luck"), pr("Moving Floor"), pr("Double Trouble"), pr("Crush Zone"), pr("Sudden Tide"), pr("Tight Squeeze"), pr("Long Haul"), pr("Relentless"), pr("Survivor")],
  },
  {
    n: 8, slug: "teams-of-machines", title: "Teams of Machines", tier: "advanced",
    outcome: "Split a job between machines and have an LLM design the hand-offs between them.",
    steps: [
      s("Why two machines", "Splitting a job", "Scout Ahead", "scout-ahead"),
      s("A scout's job", "What the scout should report", "Eyes Up"),
      s("Messages", "Short, fixed-format messages", "Signal Check"),
      s("Role split", "Who decides what", "Chain of Command"),
      s("Lost contact", "Design for silence", "Radio Silence"),
      s("Cargo", "Carrying and delivering", "Cargo Run", "cargo-run"),
      s("Machines and doors", "Buttons, doors, lifts", "Lift Lobby", "lift-lobby"),
      s("Multi-stage plans", "Stages with their own goals", "Stage by Stage"),
      s("Debugging a team", "Which machine failed?", "Whose Fault"),
      s("Mission design", "Writing the plan before the code", "Staged Mission"),
    ],
    practice: [pr("Relay"), pr("Decoy"), pr("Two Gates"), pr("Slow Scout"), pr("Overlap"), pr("Hand-off"), pr("Blind Partner"), pr("Dead Radio"), pr("Heavy Lift"), pr("Convoy")],
  },
  {
    n: 9, slug: "from-code-to-hardware", title: "From Code to Hardware", tier: "expert",
    outcome: "Take a simulated design towards a real microcontroller project, with safety rules, and know what the simulator cannot prove.",
    steps: [
      s("Simulation is not reality", "What a simulator leaves out", "Reality Gap"),
      s("Arduino-style code", "Reading setup and loop", "Setup and Loop"),
      s("Components and pins", "Naming motors and sensors", "Pin It Down"),
      s("Units and scale", "Sim units versus real units", "Scale It"),
      s("Safety first", "E-stop, watchdog, limits", "Fail Safe"),
      s("Readiness", "What must be true before building", "Readiness Check"),
      s("Bill of materials", "Parts, costs, substitutes", "Shopping List"),
      s("Review LLM-written C++", "Reading code you did not write", "Code Review"),
      s("Bring up a real robot", "Bench tests before floor tests", "Bench Test"),
      s("Report honestly", "What was and was not verified", "Honest Report"),
    ],
    practice: [pr("Cycle Crunch"), pr("Wrong Units"), pr("Runaway"), pr("Brownout"), pr("Sensor Swap"), pr("Loose Pin"), pr("Watchdog Bite"), pr("Cheap Board"), pr("Overheat"), pr("Field Fix")],
  },
  {
    n: 10, slug: "engineers-judgement", title: "Thinking Like an Engineer With Your LLM", tier: "expert",
    outcome: "Write the specification, plan the tests, review every result, and own the decision.",
    steps: [
      s("Start from the problem", "Requirements before designs", "Problem First"),
      s("Write a spec", "Measurable requirements", "Write the Spec"),
      s("Ask for alternatives", "Competing designs", "Three Designs"),
      s("Challenge the LLM", "Red-team its proposal", "Red Team"),
      s("Test before you trust", "Verification plans", "Verify First"),
      s("Risk and uncertainty", "What you do not know", "Known Unknowns"),
      s("Reviewing like a peer", "Checking work against the spec", "Peer Review"),
      s("Document the decision", "A short engineering record", "Design Record"),
      s("When not to use the LLM", "Limits and responsibility", "Your Call"),
      s("Capstone", "Spec, design, test, report", "Capstone Mission"),
    ],
    practice: [pr("Impossible Brief"), pr("Conflicting Goals"), pr("Moving Target"), pr("Incomplete Data"), pr("Sabotage"), pr("Budget Cut"), pr("Zero Info"), pr("Audit"), pr("Hand-over"), pr("Final Exam")],
  },
];

export const SLOTS = { courses: 10, lessons: 10, guided: 10, practice: 10 } as const;
