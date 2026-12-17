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
      s("One change at a time", "Why changing five things hides the cause", "Single Variable", "c4-single-variable"),
      s("Write down what changed", "A change log you hand to the LLM", "Change Log", "c4-change-log"),
      s("Give it the evidence", "Pasting the debrief with your question", "Evidence Pack", "c4-evidence-pack"),
      s("Ask why, not just fix", "Causes before cures", "Root Cause", "c4-root-cause"),
      s("Know when you are stuck", "Spotting a loop going nowhere", "Going Nowhere", "c4-going-nowhere"),
      s("Go back to what worked", "Reverting on purpose", "Undo", "c4-undo"),
      s("Try a different approach", "Restarting the design, not patching", "Fresh Start", "c4-fresh-start"),
      s("Measure progress", "Score and time as signals", "Beat Your Best", "c4-beat-your-best"),
      s("Finish the job", "Knowing when it is good enough", "Crusher Corridor", "crusher-corridor"),
    ],
    practice: [pr("Slow Drift", "c4p-slow-drift"), pr("Wobble", "c4p-wobble"), pr("Stuck Robot", "c4p-stuck-robot"), pr("Chasing Ghosts", "c4p-chasing-ghosts"), pr("Plateau", "c4p-plateau"), pr("Regression", "c4p-regression"), pr("Lucky Run", "c4p-lucky-run"), pr("Half Fixed", "c4p-half-fixed"), pr("Patchwork", "c4p-patchwork"), pr("Clean Rebuild", "c4p-clean-rebuild")],
  },
  {
    n: 5, slug: "sensing-the-world", title: "Sensing the World", tier: "intermediate",
    outcome: "Direct an LLM to write robot logic that reacts to what the robot can sense, including when the map is hidden.",
    steps: [
      s("Why sensors", "Open loop versus feedback", "Gale Ridge", "gale-ridge"),
      s("Distance sensing", "If something is close, turn", "Rangefinder", "c5-rangefinder"),
      s("Finding the goal", "Steering toward a signal", "Follow the Beacon", "c5-follow-the-beacon"),
      s("Remembering", "Using memory in a program", "Memory Lane", "c5-memory-lane"),
      s("Noisy sensors", "Why readings jitter", "Static", "c5-static"),
      s("Several sensors at once", "Combining readings", "Two Eyes", "c5-two-eyes"),
      s("Describe a behaviour", "Telling the LLM a rule, not a program", "Rule of Thumb", "c5-rule-of-thumb"),
      s("Blind Mode", "Working without seeing the map", "Blind Crossing", "c5-blind-crossing"),
      s("Cycle budgets", "Cheap computers and short programs", "Tiny Brain", "c5-tiny-brain"),
      s("Reactive and stable", "Avoiding twitchy control", "Steady Hands", "c5-steady-hands"),
    ],
    practice: [pr("Fog Bank", "c5p-fog-bank"), pr("Mirror Maze", "c5p-mirror-maze"), pr("Loose Wire", "c5p-loose-wire"), pr("Echo", "c5p-echo"), pr("Narrow Sight", "c5p-narrow-sight"), pr("Slow Reflex", "c5p-slow-reflex"), pr("Lost and Found", "c5p-lost-and-found"), pr("Wrong Sensor", "c5p-wrong-sensor"), pr("Dark Hall", "c5p-dark-hall"), pr("Pit Choir", "c5p-pit-choir")],
  },
  {
    n: 6, slug: "trade-offs", title: "Budgets and Trade-offs", tier: "intermediate",
    outcome: "Compare designs on cost, weight, power and risk, and defend a choice to your LLM and yourself.",
    steps: [
      s("Everything costs", "Cost, mass and battery together", "Skyline Run", "skyline-run"),
      s("Heavy or light", "Hull choices", "Heavy or Light", "c6-heavy-or-light"),
      s("Power and range", "Battery against speed", "Last Drop", "c6-last-drop"),
      s("Motors and wheels", "Drive and motor pairings", "Right Tool", "c6-right-tool"),
      s("The cheapest that works", "Minimum viable design", "Penny Pincher", "c6-penny-pincher"),
      s("Spend where it matters", "Putting the budget on the weak point", "Weak Link", "c6-weak-link"),
      s("Ask for trade-offs", "Prompting for pros and cons", "Pros and Cons", "c6-pros-and-cons"),
      s("Decide and defend", "Writing down why", "Decision Record", "c6-decision-record"),
      s("Optimise one number", "Tuning for score or for time", "Fast and Cheap", "c6-fast-and-cheap"),
      s("When to pay more", "Cost of failure versus cost of parts", "Vault Run", "vault-run"),
    ],
    practice: [pr("Shoestring", "c6p-shoestring"), pr("Overbuilt", "c6p-overbuilt"), pr("Fuel Gauge", "c6p-fuel-gauge"), pr("Heavy Haul", "c6p-heavy-haul"), pr("Balanced Act", "c6p-balanced-act"), pr("Cheap Seats", "c6p-cheap-seats"), pr("Overkill", "c6p-overkill"), pr("Two Budgets", "c6p-two-budgets"), pr("Quick Win", "c6p-quick-win"), pr("Value Run", "c6p-value-run")],
  },
  {
    n: 7, slug: "designs-that-survive", title: "Designs That Survive", tier: "advanced",
    outcome: "Test a design across many layouts, find the failure modes, and ask an LLM to harden rather than tune.",
    steps: [
      s("One lucky run", "Why a single win proves little", "Field Test", "c7-field-test"),
      s("Many maps", "Testing across seeds", "Five Maps", "c7-five-maps"),
      s("Failure modes", "List how it can fail", "Failure List", "c7-failure-list"),
      s("Margins", "Safety margins on speed and power", "Safe Margin", "c7-safe-margin"),
      s("Hazards by kind", "Pits, floods, belts, drones, crushers", "Hazard Mix", "c7-hazard-mix"),
      s("Edge cases", "Worst-case start positions", "Worst Start", "c7-worst-start"),
      s("Harden, do not tune", "Fix the cause across maps", "Harden It", "c7-harden-it"),
      s("Test plan", "Writing a short test plan with the LLM", "Test Plan", "c7-test-plan"),
      s("Certify", "Passing a certification trial", "Field Certificate"),
      s("Transfer", "A design that carries between missions", "Proving Finals", "proving-finals"),
    ],
    practice: [pr("Odd Seeds", "c7p-odd-seeds"), pr("Bad Luck", "c7p-bad-luck"), pr("Moving Floor", "c7p-moving-floor"), pr("Double Trouble", "c7p-double-trouble"), pr("Crush Zone", "c7p-crush-zone"), pr("Sudden Tide", "c7p-sudden-tide"), pr("Tight Squeeze", "c7p-tight-squeeze"), pr("Long Haul", "c7p-long-haul"), pr("Relentless", "c7p-relentless"), pr("Survivor", "c7p-survivor")],
  },
  {
    n: 8, slug: "teams-of-machines", title: "Teams of Machines", tier: "advanced",
    outcome: "Split a job between machines and have an LLM design the hand-offs between them.",
    steps: [
      s("Why two machines", "Splitting a job", "Scout Ahead", "scout-ahead"),
      s("A scout's job", "What the scout should report", "Eyes Up", "c8-eyes-up"),
      s("Messages", "Short, fixed-format messages", "Signal Check", "c8-signal-check"),
      s("Role split", "Who decides what", "Chain of Command", "c8-chain-of-command"),
      s("Lost contact", "Design for silence", "Radio Silence", "c8-radio-silence"),
      s("Cargo", "Carrying and delivering", "Cargo Run", "cargo-run"),
      s("Machines and doors", "Buttons, doors, lifts", "Lift Lobby", "lift-lobby"),
      s("Multi-stage plans", "Stages with their own goals", "Stage by Stage", "c8-stage-by-stage"),
      s("Debugging a team", "Which machine failed?", "Whose Fault", "c8-whose-fault"),
      s("Mission design", "Writing the plan before the code", "Staged Mission", "c8-staged-mission"),
    ],
    practice: [pr("Relay", "c8p-relay"), pr("Decoy", "c8p-decoy"), pr("Two Gates", "c8p-two-gates"), pr("Slow Scout", "c8p-slow-scout"), pr("Overlap", "c8p-overlap"), pr("Hand-off", "c8p-hand-off"), pr("Blind Partner", "c8p-blind-partner"), pr("Dead Radio", "c8p-dead-radio"), pr("Heavy Lift", "c8p-heavy-lift"), pr("Convoy", "c8p-convoy")],
  },
  {
    n: 9, slug: "from-code-to-hardware", title: "From Code to Hardware", tier: "expert",
    outcome: "Take a simulated design towards a real microcontroller project, with safety rules, and know what the simulator cannot prove.",
    steps: [
      s("Simulation is not reality", "What a simulator leaves out", "Reality Gap", "c9-reality-gap"),
      s("Arduino-style code", "Reading setup and loop", "Setup and Loop", "c9-setup-and-loop"),
      s("Components and pins", "Naming motors and sensors", "Pin It Down", "c9-pin-it-down"),
      s("Units and scale", "Sim units versus real units", "Scale It", "c9-scale-it"),
      s("Safety first", "E-stop, watchdog, limits", "Fail Safe", "c9-fail-safe"),
      s("Readiness", "What must be true before building", "Readiness Check", "c9-readiness-check"),
      s("Bill of materials", "Parts, costs, substitutes", "Shopping List", "c9-shopping-list"),
      s("Review LLM-written C++", "Reading code you did not write", "Code Review", "c9-code-review"),
      s("Bring up a real robot", "Bench tests before floor tests", "Bench Test", "c9-bench-test"),
      s("Report honestly", "What was and was not verified", "Honest Report", "c9-honest-report"),
    ],
    practice: [pr("Cycle Crunch", "c9p-cycle-crunch"), pr("Wrong Units", "c9p-wrong-units"), pr("Runaway", "c9p-runaway"), pr("Brownout", "c9p-brownout"), pr("Sensor Swap", "c9p-sensor-swap"), pr("Loose Pin", "c9p-loose-pin"), pr("Watchdog Bite", "c9p-watchdog-bite"), pr("Cheap Board", "c9p-cheap-board"), pr("Overheat", "c9p-overheat"), pr("Field Fix", "c9p-field-fix")],
  },
  {
    n: 10, slug: "engineers-judgement", title: "Thinking Like an Engineer With Your LLM", tier: "expert",
    outcome: "Write the specification, plan the tests, review every result, and own the decision.",
    steps: [
      s("Start from the problem", "Requirements before designs", "Problem First", "c10-problem-first"),
      s("Write a spec", "Measurable requirements", "Write the Spec", "c10-write-the-spec"),
      s("Ask for alternatives", "Competing designs", "Three Designs", "c10-three-designs"),
      s("Challenge the LLM", "Red-team its proposal", "Red Team", "c10-red-team"),
      s("Test before you trust", "Verification plans", "Verify First", "c10-verify-first"),
      s("Risk and uncertainty", "What you do not know", "Known Unknowns", "c10-known-unknowns"),
      s("Reviewing like a peer", "Checking work against the spec", "Peer Review", "c10-peer-review"),
      s("Document the decision", "A short engineering record", "Design Record", "c10-design-record"),
      s("When not to use the LLM", "Limits and responsibility", "Your Call", "c10-your-call"),
      s("Capstone", "Spec, design, test, report", "Capstone Mission", "c10-capstone-mission"),
    ],
    practice: [pr("Impossible Brief", "c10p-impossible-brief"), pr("Conflicting Goals", "c10p-conflicting-goals"), pr("Moving Target", "c10p-moving-target"), pr("Incomplete Data", "c10p-incomplete-data"), pr("Sabotage", "c10p-sabotage"), pr("Budget Cut", "c10p-budget-cut"), pr("Zero Info", "c10p-zero-info"), pr("Audit", "c10p-audit"), pr("Hand-over", "c10p-hand-over"), pr("Final Exam", "c10p-final-exam")],
  },
];

export const SLOTS = { courses: 10, lessons: 10, guided: 10, practice: 10 } as const;
