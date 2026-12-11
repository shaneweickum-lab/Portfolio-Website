// Workshop projects. Each entry is drawn from the project write-ups that lived in this repository's
// earlier site content (see git history); nothing here adds metrics, users, awards or links that
// weren't already there. Seeded into `projects` by scripts/seed-projects.mjs (idempotent by slug).
// Edit statuses/links in the database (or here, then run the seed with --update).

export type ProjectStatus = "active" | "shipped" | "experimental" | "archived";

export interface ProjectSeed {
  slug: string;
  title: string;
  summary: string;
  description: string; // markdown subset for <Prose>
  status: ProjectStatus;
  tech: string[];
  url: string | null;
  repo_url: string | null;
  featured: boolean;
  sort_order: number;
  published: boolean;
}

const EARLIER_SITE_NOTE =
  "*Status note: the interactive version of this project was part of an earlier version of this site and isn't currently online. The code remains in the repository history.*";

export const PROJECTS: ProjectSeed[] = [
  {
    slug: "airgap-optical-data-transfer",
    title: "Airgap: Optical Data Transfer",
    summary:
      "Send a file from one screen to another device's camera, with no cable, network, or pairing. Data travels as a grid of colour.",
    description: `Airgap moves a file between two devices using only a screen and a camera. The sender draws a small grid of coloured cells; the receiver watches it through its camera and rebuilds the file.

## How it works

- **The picture.** Each frame is an 8×8 grid of colour cells, with four corner markers and a fifth check marker so the receiver can tell it is looking at the right thing.
- **Seeing straight.** The camera rarely sees a screen head-on, so the receiver computes an exact four-point transform (a homography) from the corner markers to flatten the view back into a square grid.
- **Colour that survives a room.** Colour looks different under different light and cameras, so every frame includes calibration swatches that the receiver uses to correct what it reads.
- **Tolerating missed frames.** Instead of sending numbered pieces, the sender uses a linear fountain code over GF(2): each frame carries a mix of pieces, and the receiver solves for the file with incremental Gauss-Jordan elimination. Missing a frame costs a little time, not the transfer.
- **Avoiding blur.** A frame counts only when two consecutive reads agree, which filters out half-captured transitions.

## What is and isn't verified

End to end, the pipeline was verified working in a browser. Reading from a real camera aimed at a real screen in an uncontrolled room was not verified, and the original write-up says so plainly. An ultrasound channel was planned as an alternative.

The project was built with Claude Code as an implementation partner.

${EARLIER_SITE_NOTE}`,
    status: "archived",
    tech: ["Next.js", "Canvas API", "getUserMedia", "Fountain codes", "Linear algebra"],
    url: null,
    repo_url: null,
    featured: true,
    sort_order: 10,
    published: true,
  },
  {
    slug: "camera-math-solver",
    title: "Camera Math Solver",
    summary:
      "Point your camera at arithmetic or a simple equation and get the answer, with all the reading and solving done in your browser.",
    description: `The Camera Math Solver reads printed arithmetic and single-variable linear equations from a live camera feed and solves them on the device. Nothing is uploaded.

## How it works

- **Reading.** Text recognition (Tesseract.js, running as WebAssembly) reads the frame. A result is only accepted after two passes in a row agree, and you can freeze the frame while you look at it.
- **Solving.** Arithmetic goes to mathjs. For equations with one unknown, the solver evaluates the difference between the two sides at x = 0, 1 and 2; if those points don't fit a straight line, it declines rather than guess.
- **Known weak spots.** The write-up documents how OCR commonly goes wrong on maths: × read as x, a dropped caret in exponents, a slash merging with neighbouring digits. Those are handled where possible and called out where not.

## Handwriting

An experimental handwriting engine (TrOCR through transformers.js) exists as an option. Its accuracy on real handwriting was not verified, and the original note says so.

${EARLIER_SITE_NOTE}`,
    status: "archived",
    tech: ["Next.js", "TypeScript", "Tesseract.js", "mathjs", "transformers.js", "Canvas API"],
    url: null,
    repo_url: null,
    featured: true,
    sort_order: 20,
    published: true,
  },
  {
    slug: "freeloom",
    title: "FreeLoom",
    summary:
      "A transcript and portfolio app for homeschool and unschool families, built so a learning log can become a record a school or college can read.",
    description: `FreeLoom helps homeschool and unschool families turn day-to-day learning into transcripts and portfolios.

## How it works

- **A Learning Log that doesn't call an outside AI service.** Entries are classified, related material is found by comparing feature-hashed vectors with cosine similarity, and the result is composed from hand-authored fragments and then checked for confidence. The aim is that the output stays grounded rather than inventing detail.
- **Privacy built into the database.** Row-level security keeps each account's data to itself. Two deliberate exceptions exist: a public transcript share link, and a consent-gated, one-hour administrator access path protected by a database trigger.
- **Careful with numbers.** Credits are stored as integer hundredths so rounding never drifts.

## Where it stands

The app is live for provisioned family accounts and is still pre-launch as a public product.`,
    status: "active",
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Postgres", "pgvector"],
    url: "https://freeloom.io",
    repo_url: null,
    featured: true,
    sort_order: 30,
    published: true,
  },
  {
    slug: "brass-note-studios",
    title: "Brass Note Studios",
    summary:
      "A commissioned-songwriting studio site with a hand-built chatbot and a loop that turns its unanswered questions into proposed fixes.",
    description: `Brass Note Studios is a site for commissioned songs. The music is made with Suno AI, and the site says so plainly.

## How it works

- **A chatbot built by hand.** "Benny" runs on AIML 2.0, a rule-based format, with recursive pattern reduction (SRAI) up to eight levels deep.
- **Learning from what it can't answer.** Questions Benny can't match are logged to Upstash Redis. Every 48 hours a Vercel Cron job sends the log to Claude Haiku, which writes up a proposed fix as a GitHub Issue.
- **A person stays in charge.** Nothing changes until a human adds an \`approved\` label; that label triggers a Claude Code CLI action to implement the fix.`,
    status: "shipped",
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "Upstash Redis", "Claude Haiku", "GitHub Actions"],
    url: "https://brassnotestudios.com",
    repo_url: null,
    featured: false,
    sort_order: 40,
    published: true,
  },
  {
    slug: "maze-runner",
    title: "Maze Runner",
    summary:
      "Generate mazes, solve them by hand or with classic search algorithms, and see how \"blind\" a solver can be and still succeed.",
    description: `Maze Runner is a playground for pathfinding. It builds procedural mazes you can play yourself, or hand to an algorithm: BFS, A*, DFS, Flood Fill, or a Wall Follower.

## Ideas it explores

- **Blind versus god mode.** In god mode a solver sees the whole maze. In blind mode only the Flood Fill and Wall Follower solvers are available, because they work from what they discover.
- **Difficulty by braiding.** Removing dead ends ("braiding") creates loops, which changes how hard a maze is for a wall follower.
- **A Micromouse nod.** Includes the classic 16×16 layout, a homage to the Micromouse robot competition.

## A measured result

On 24×24 mazes with a centre goal, the Wall Follower succeeded about 78% of the time at 15% braiding, 47% at 35%, 18% at 60%, and 7% at 100%.

A third phase, a language-model player, was planned and not started.

${EARLIER_SITE_NOTE}`,
    status: "archived",
    tech: ["Next.js", "TypeScript", "Canvas API", "Procedural generation", "Graph search"],
    url: null,
    repo_url: null,
    featured: false,
    sort_order: 50,
    published: true,
  },
  {
    slug: "narrate-read-aloud",
    title: "Narrate: Read Aloud",
    summary:
      "Drop in a manuscript and have it read aloud with a device voice or an optional neural voice, all running in your browser.",
    description: `Narrate reads a manuscript aloud. Files are parsed in the browser (.txt, .md via the marked lexer, and .docx via mammoth.js), so the text never leaves your device.

## How it works

- **Two voices.** The default is the voice built into your device through the Web Speech API. An opt-in neural voice (Kokoro-82M, run through kokoro-js with Transformers.js and ONNX/WebAssembly) downloads once, is cached, and falls back to the device voice if it can't run.
- **A change of design.** The first version used a FastAPI backend with Piper and python-docx; moving everything client-side made it simpler and private.
- **What's next.** PDF and MP3 export were listed as future work.

${EARLIER_SITE_NOTE}`,
    status: "archived",
    tech: ["Next.js", "Web Speech API", "Kokoro-82M", "kokoro-js", "mammoth.js", "marked"],
    url: null,
    repo_url: null,
    featured: false,
    sort_order: 60,
    published: true,
  },
  {
    slug: "fact-lock-claude-skill",
    title: "Fact Lock (Claude skill)",
    summary:
      "A Claude skill for non-fiction and fact-dependent writing: it interviews you first, grounds claims in your sources, and flags anything it can't verify.",
    description: `Fact Lock is a skill for Claude and Claude Code, version 1.0.0, for writing where accuracy matters.

## What it does

- **Starts with an interview.** Before writing, it asks about your source material, citation style, and how gaps should be handled.
- **Hybrid sourcing.** It works from the sources you provide, and anything verified externally is flagged as such.
- **Doesn't invent.** No made-up statistics or citations; gaps are named instead of filled.

${EARLIER_SITE_NOTE}`,
    status: "archived",
    tech: ["Claude skills", "Prompt design"],
    url: null,
    repo_url: null,
    featured: false,
    sort_order: 70,
    published: true,
  },
  {
    slug: "fiction-world-bible-claude-skill",
    title: "Fiction World Bible (Claude skill)",
    summary:
      "A Claude skill that keeps an author's story world consistent: canon locked, new facts flagged rather than invented.",
    description: `Fiction World Bible is a skill for Claude and Claude Code, version 1.0.0, aimed at long-form original fiction.

## What it does

- **Canon lock.** Established facts about characters, places and timeline are kept consistent.
- **New facts are flagged, not invented.** When a draft needs something that isn't established, it's marked for the author to decide.
- **Setup interview.** It begins by asking about the project before generating anything.
- **Prose rules calibrated to the author's own voice.**

${EARLIER_SITE_NOTE}`,
    status: "archived",
    tech: ["Claude skills", "Prompt design"],
    url: null,
    repo_url: null,
    featured: false,
    sort_order: 80,
    published: true,
  },
];
