// Workshop articles ("Field Notes"). All writing is original. Content uses the markdown subset
// supported by <Prose> (## / ### headings, paragraphs, lists, > quotes, **bold**, *italic*).
// Seeded into `articles` by scripts/seed-articles.mjs (idempotent by slug).
// Deliberately teaches durable concepts: no model names, benchmarks, prices or release dates.

export type ArticleCategory = "explainer" | "how-to" | "opinion";

export interface ArticleSeed {
  slug: string;
  title: string;
  category: ArticleCategory;
  excerpt: string;
  tags: string[];
  featured: boolean;
  published_at: string; // ISO date
  content: string;
}

export const ARTICLES: ArticleSeed[] = [
  {
    slug: "what-a-large-language-model-really-is",
    title: "What a Large Language Model Really Is (and Isn't)",
    category: "explainer",
    excerpt:
      "A plain-English picture of what is happening when you chat with an AI assistant: what it was built to do, why that makes it so useful, and where the picture stops being true.",
    tags: ["llm", "fundamentals", "beginners"],
    featured: true,
    published_at: "2026-10-21T14:00:00Z",
    content: `Most people meet a large language model (an LLM) through a chat box. You type something, text comes back, and it is natural to imagine a very well-read person on the other side. That picture is useful for about five minutes and then it starts to mislead you. Here is a better one.

## The one job it was trained for

An LLM is a program trained on a huge amount of text to do one thing: given some text, predict what text is likely to come next. That is the whole training goal. Not "be truthful", not "understand the world", not "help the user". Predict the next piece of text.

It turns out that getting very good at that one job forces a model to pick up a lot along the way: grammar, style, common facts, how arguments are shaped, how code is structured, how a recipe is usually written. A model that can continue "The capital of France is" correctly has, in some sense, absorbed that fact. A model that can continue half-finished Python code has absorbed something about programming.

When you chat with it, the program produces its reply one small piece at a time. It looks at everything so far (your message, the conversation, its own words so far), works out a range of plausible next pieces, picks one, adds it to the text, and repeats. The reply you read is the result of that loop running hundreds of times.

## From text-continuer to assistant

A raw model that only continues text is not very pleasant to talk to. If you typed a question, it might continue with more questions, as though your text were the start of a quiz. So the models behind assistants get additional training, usually on examples of good question-and-answer behaviour and on human feedback about which replies are better. This is what makes the model answer your question, follow instructions, and keep a helpful tone. The details differ between systems, but the idea is the same: the same next-piece predictor, steered toward being an assistant.

## What this explains

Once you hold this picture, several behaviours stop being mysterious:

- **It is great at language tasks.** Summarising, rewriting, translating, explaining, drafting, reformatting. These are all "produce text that fits what came before", which is exactly the trained skill.
- **It sounds confident.** Fluent, well-formed text is what it was trained to produce. Confidence in the tone tells you about the style, not about whether the content is correct.
- **It can be wrong in a convincing way.** A plausible next sentence and a true next sentence are not the same thing. (There is a whole article on this one.)
- **It has no memory of you by default.** The model itself does not carry yesterday's conversation into today's. When an app seems to remember you, the app is feeding saved notes or earlier messages back in as part of the text.
- **It is sensitive to how you phrase things.** Different wording gives different starting text, which gives different continuations.

## What it is not

It is not a search engine. A search engine looks things up and hands you the pages. A model generates text from patterns stored in its parameters, which are the billions of numbers that training adjusted. Some assistants are connected to search or other tools, and then they can look things up, but that is an added capability around the model, not something the model does on its own.

It is not a database of facts either. Facts are in there in a blurry, compressed form, much like how you might remember the gist of a book you read years ago. Common, widely repeated facts are usually solid. Obscure details, exact numbers, and precise quotations are where the blur shows.

And it is not a person. People have asked whether these systems "really understand". That is an interesting question and thoughtful people disagree about it. For practical use you do not have to settle it. What helps more is a working rule: treat it as a very fast, very widely read collaborator that has no way of checking its own work.

## A practical way to use this picture

Ask yourself two questions before relying on an answer:

1. **Is this a language task or a lookup task?** Rewriting your email is a language task, so lean in. "What is the exact dosage of this medication" is a lookup task, so go to the authoritative source.
2. **Can I check the result cheaply?** Code can be run. A summary can be compared with the original. A claim can be searched. The more checkable the output, the safer it is to use.

## The short version

An LLM is a next-text predictor, trained at enormous scale and then steered to behave like an assistant. That is why it is astonishingly useful for working with language, and why it should not be treated as an oracle. Keep both facts in your head and you will already be using it better than most people.

If a word in here was new, the [glossary](/workshop/glossary) explains it in the same plain style.`,
  },
  {
    slug: "why-ai-makes-things-up",
    title: "Why AI Makes Things Up, and How to Work With That",
    category: "explainer",
    excerpt:
      "'Hallucination' sounds mysterious, but the cause is ordinary. Here is why assistants invent details, where it is most likely to happen, and the habits that keep you safe.",
    tags: ["hallucination", "reliability", "fundamentals"],
    featured: true,
    published_at: "2026-10-28T14:00:00Z",
    content: `You ask an AI assistant for sources and it hands you three tidy citations. You look one up and it does not exist. People call this "hallucination", a word that makes it sound like a rare glitch. It is closer to a built-in tendency, and once you see why, you can work with it instead of being surprised by it.

## Plausible is not the same as true

A language model is trained to produce text that fits what came before. When it reaches a gap in what it knows, nothing inside it stops and says "I do not have that". The machinery that fills in plausible text just keeps running. The result is a sentence shaped like a correct answer, with a real-sounding name, a real-sounding date, a real-sounding journal.

Think of someone confidently finishing your sentences at a party about a subject they only half know. They are not lying; they are pattern-completing. The model is doing the same thing, only fluently and at scale.

## Where it is most likely to happen

Mistakes are not evenly spread. Treat these as the high-risk areas:

- **Specific, checkable details.** Exact numbers, dates, page numbers, quotations, URLs, legal citations, product specifications.
- **Obscure topics.** The less often something appeared in the training text, the blurrier the model's grasp of it. A famous historical event is safe ground; a small local company is not.
- **Anything recent.** A model only knows what was in its training data, which stopped at some point. Unless it is connected to search, it may not know about newer events and may guess.
- **Questions with a false premise.** Ask "Why did the 1987 treaty ban X?" and, if there was no such treaty, the model may happily explain it.
- **Requests for sources.** Because a citation is just a pattern (author, title, year, journal), the model can generate a perfect-looking one without any real paper behind it.

## Why a confident tone is no help

The tone of a reply tells you nothing about its accuracy, because fluent, assured writing is exactly what the model was trained to produce. Treat the tone as formatting. Judge the content.

## Habits that genuinely help

None of these make errors impossible. All of them shrink the problem.

**1. Give it the source and ask it to stay inside it.** Paste the document, then ask for an answer based only on that text. This is the single most effective habit. The model's job changes from "recall" to "read and summarise", which is much closer to its strengths. You can add: "If the answer is not in the text, say so."

**2. Ask for quotes you can verify.** "Quote the sentence that supports each point." Now you can check the quote against the document in seconds.

**3. Make "I do not know" an acceptable answer.** Saying so in your prompt does help in practice, though it is not a guarantee. Something like: "If you are not sure, say so rather than guessing."

**4. Check the details that matter.** Looking up any name, number, or citation that your decision depends on takes a minute and can save you from embarrassment or real harm. If an assistant gives you a source, find the real thing yourself.

**5. Use tools for tools' jobs.** Calculators for arithmetic, search for current facts, a code runner for code. If your assistant can use these, great. If not, do it yourself.

**6. Keep the stakes in mind.** Brainstorming names for a project? Mistakes cost nothing. Medical, legal, or financial decisions? Treat the assistant as a way to prepare good questions for a qualified person, not as the answer.

## A quick test you can run

Ask an assistant about something you know very well but that is not famous, such as your own small town, a niche hobby, or a minor character from a book you love. Watch for the moment it states something wrong with full confidence. That moment is worth feeling once, because it calibrates your instincts for every other topic.

## The honest takeaway

The tendency to invent is not a bug someone forgot to fix; it comes from how the technology works, and people are working on reducing it in various ways. Reduced does not mean gone. For now the healthy stance is neither fear nor blind trust. Use the assistant for what it is good at, give it your own source material whenever accuracy matters, and verify the small number of facts that carry weight.

That stance is not a limitation on using AI. It is what using it well looks like.`,
  },
  {
    slug: "asking-better-questions-of-an-ai-assistant",
    title: "Asking Better Questions of an AI Assistant",
    category: "how-to",
    excerpt:
      "Better answers mostly come from better asking. A practical set of habits for giving context, shaping the output, and improving a reply instead of starting over.",
    tags: ["prompting", "how-to", "beginners"],
    featured: true,
    published_at: "2026-11-04T14:00:00Z",
    content: `People often describe "prompt engineering" as if it were a secret code. It is mostly what a good manager or a good client does when they hand over a task: say what you want, say why, and say what good looks like. Here are the habits that make the biggest difference.

## 1. Say what you are actually trying to do

Compare these two requests:

> Write a bio for me.

> I'm a high-school teacher applying to run an after-school robotics club. Write a three-sentence bio for the application form. Friendly and plain, no buzzwords.

The second gives the assistant a purpose, a place the text will live, a length, and a tone. The first leaves all of that to guesswork, so you get a generic average of all bios.

A useful checklist for any request:

- **Goal:** what is this for?
- **Audience:** who will read it?
- **Format:** an email, a table, bullet points, three options?
- **Length:** roughly how long?
- **Tone:** formal, warm, blunt, playful?
- **Constraints:** anything it must include or avoid?

You rarely need all six. Pick the ones where a wrong guess would cost you a rewrite.

## 2. Show an example

If you have a sample of the style you want, paste it. "Here is an email I wrote that I liked. Write the next one in the same voice." Examples communicate things that are hard to describe, such as rhythm, humour, and how formal you are.

## 3. Give it the material to work from

Assistants do far better when the facts are in front of them. If you want a summary of a document, paste the document. If you want advice on your spreadsheet formula, paste the formula and a few sample rows. This also reduces the chance of invented details (see the article on why AI makes things up).

## 4. Break big jobs into steps

"Plan my whole business" gets you mush. Try instead:

1. Ask for a list of questions it would need answered to plan well.
2. Answer them.
3. Ask for an outline.
4. Work through the outline one section at a time.

Each step is small enough that you can see whether it is going in the right direction, and correct it early.

## 5. Let it ask you questions

One of the most underused moves: "Before you answer, ask me any questions you need." The assistant will surface the missing context you did not think to provide. You can cap it ("ask up to five questions") so it does not interrogate you.

## 6. Improve the reply instead of starting over

When the first answer is almost right, say what is off, specifically:

- "Keep the structure but make the tone less formal."
- "The second paragraph repeats the first. Merge them."
- "Too long. Cut it to half, and keep the part about the deadline."

Specific feedback gets better results than "try again". It also teaches you what your own preferences are.

## 7. Ask for options when taste is involved

If you are choosing a name, a headline, or an approach, ask for several and the reasoning behind each. Then pick, mix, and refine. Treat the assistant as a source of drafts, not a decision maker.

## 8. Ask it to explain, not just answer

When you are learning, add "explain it as if I'm new to this" or "walk me through your reasoning". You get something you can understand and check, which is more valuable than a bare answer. A good follow-up is "what would be a common mistake here?"

## 9. Tell it what to avoid

Clichés, jargon, hedging, emojis, bullet points, a particular phrase you hate. Short negative instructions work well: "No corporate buzzwords. No exclamation marks."

## A before-and-after

**Before:** "Explain machine learning."

**After:** "I'm a nurse with no maths background. Explain machine learning in about 200 words using a hospital example, then give me three terms I should learn next."

Notice that nothing here is clever. It is just specific.

## What does not help much

Magic phrases, threats, or flattery. You may see advice like "take a deep breath" or "you are the world's best expert". Some of these appear to help a little in some systems, but they are unreliable and they change as models change. Clear context beats a trick every time.

## The habit underneath all of them

Imagine you were handing this task to a smart colleague who has never met you, cannot see your screen, and is about to leave the room. What would you write down so they can succeed without calling you? Write that. Then, when the result arrives, read it critically and steer.

Do that consistently and you will get better results than most people, whatever the tool or version.`,
  },
  {
    slug: "tokens-and-context-windows",
    title: "Tokens and Context Windows: Why Long Chats Drift",
    category: "explainer",
    excerpt:
      "Two terms that explain a lot of everyday AI weirdness: why long conversations lose the plot, why limits exist, and what to do about it.",
    tags: ["tokens", "context-window", "fundamentals"],
    featured: false,
    published_at: "2026-11-11T14:00:00Z",
    content: `If you have ever had a long conversation with an AI assistant and noticed it forgetting an instruction you gave at the start, you have met the context window. Two terms, **tokens** and **context window**, explain a surprising amount of everyday behaviour.

## What a token is

Models do not read letters or whole words. They read **tokens**, which are chunks of text. A short common word is often one token. A longer or rarer word might be split into several pieces. Punctuation and spaces count too.

As a rough rule of thumb for ordinary English, a token is a bit less than one word, so a thousand words is somewhere around a thousand-plus tokens. This is only an approximation. It varies between models, and other languages, code, and unusual text can use more tokens for the same amount of meaning.

You do not need to count tokens by hand. What matters is the idea: **everything the model handles is measured in tokens, and there is a budget.**

## What a context window is

The **context window** is the maximum amount of text, measured in tokens, that the model can look at in one go. It is like the size of the desk the model works on. Everything it needs has to fit on the desk at the same time:

- your current message,
- the earlier messages in the conversation,
- any documents you pasted,
- hidden instructions set by the app,
- and the reply it is writing.

Notice the last item. The reply also uses the budget. A very long prompt can leave little room for the answer.

## Why the model "forgets"

The model does not have a memory that persists beyond the desk. For each reply, the app sends the model the conversation so far as one big block of text. If the conversation has grown beyond the window, something has to give. Apps handle this in different ways: dropping the oldest messages, summarising them, or refusing to continue. If an early instruction has been dropped or squashed into a summary, the model really does not see it any more, and its behaviour changes.

## Why long chats drift even before the limit

Fitting in the window is not the same as being used well. Several things can go wrong in a very long conversation:

- **Dilution.** Your original instruction is now a tiny fraction of the text. Newer messages pull the conversation in other directions.
- **Contradictions.** Over a long chat you may have changed your mind several times. The model sees all versions and may follow the wrong one.
- **Uneven attention.** Some studies and plenty of user experience suggest that models can use information at the beginning and end of a very long input more reliably than information buried in the middle. It varies by model, so treat it as a tendency rather than a rule.
- **Earlier mistakes stick.** If an incorrect statement appears early on, later replies can build on it.

## What to do about it

1. **Start a fresh conversation for a new topic.** This is the simplest and most effective habit. A clean desk beats a cluttered one.
2. **Restate the important rules.** If you have a non-negotiable constraint, repeat it when it matters. "Remember, keep this under 150 words."
3. **Summarise and carry forward.** At a natural pause, ask: "Summarise what we have decided so far in a short list." Start a new chat with that summary pasted in. You keep the substance and drop the clutter.
4. **Paste only what is relevant.** Dumping an entire 80-page report when you need one section wastes budget and can distract the model. Trim to the parts that matter.
5. **Correct clearly.** If you changed your mind, say "Ignore my earlier request about X; here is the new version" instead of assuming it will work it out.
6. **Watch for the signs.** Repeating itself, ignoring earlier rules, mixing up details: these are cues to restart rather than argue.

## Why limits exist at all

Working with more text takes more computing effort, and the effort grows quickly with length. That is why providers set limits and why larger windows tend to cost more to run. The specifics change often, so check the current limits for the tool you use rather than trusting any number you read in an article, including this one.

## What it means for builders

If you build with these models, the context window is a design constraint. You decide what goes in: which documents, how much history, what instructions. A lot of practical AI engineering is really about **choosing the right text to put on the desk** (which is where ideas like search and retrieval come in).

## The short version

Tokens are the units, the context window is the size of the desk, and the model only sees what is on the desk right now. Keep the desk tidy, restate what matters, and start fresh when the pile gets messy.`,
  },
  {
    slug: "embeddings-and-search-explained-with-a-library",
    title: "Embeddings and Search, Explained with a Library",
    category: "explainer",
    excerpt:
      "How can software find a passage about 'broken lamp refunds' when you searched for 'my light arrived smashed'? A library, a shelf of meaning, and the idea behind modern AI search.",
    tags: ["embeddings", "search", "rag"],
    featured: false,
    published_at: "2026-11-18T14:00:00Z",
    content: `Imagine two ways of finding a book in a library. In the first, you look up exact words in an index: if the word "lamp" is not in the title or subject list, you will not find it. In the second, you ask a librarian who understands what you mean. You say "my light arrived smashed" and she walks you to the shelf about damaged goods and returns.

Embeddings are how software gets the second kind of search. Here is the idea without any maths.

## Keyword search: matching words

Traditional search compares the words you typed with the words in the documents. It is fast, predictable, and excellent when you know the exact term (an error code, a person's name, a product number). It struggles when you and the document use different words for the same thing. "Smashed" and "damaged", "refund" and "money back".

## Embeddings: a place for every piece of meaning

An **embedding** is a list of numbers that represents a piece of text, produced by a special kind of model. You can picture it as a position on an enormous map. The training of that model arranges the map so that pieces of text with similar meaning end up close together, and different meanings sit far apart.

On this map, "my light arrived smashed" lands near "policy for damaged items" and far from "opening hours". Nobody wrote a rule for that. The model learned the arrangement from a large amount of text.

The list of numbers is usually hundreds or thousands long, so the "map" has hundreds or thousands of directions, not two. You cannot visualise it, but the idea of "near" and "far" still works. Software measures how close two embeddings are with a simple formula (a common one is called cosine similarity), so "how related are these two texts?" becomes a number.

## Semantic search in four steps

1. **Prepare.** Split your documents into passages (often called *chunks*), such as a paragraph or a few hundred words each.
2. **Embed.** Turn every chunk into an embedding and store them, often in a **vector database** (a store designed to find the nearest points quickly).
3. **Ask.** When someone types a question, embed the question the same way.
4. **Retrieve.** Find the stored chunks whose embeddings are closest to the question's. Those are your best matches.

That is semantic search. It finds passages by meaning rather than exact wording.

## Where the AI assistant comes in: RAG

Often the retrieved chunks are handed to a language model with the question: "Answer using only these passages." This pattern is called **retrieval-augmented generation**, or **RAG**. It is popular because it gives an assistant access to your own material (company policies, class notes, manuals) without retraining it, and it makes the answer easier to check because you can point to the source chunk. (This connects to the article on why assistants make things up: giving the model the source reduces, though never eliminates, invention.)

## Things that quietly go wrong

Semantic search is powerful, not magic. Watch for:

- **Chunk size.** Chunks that are too small lose context; chunks that are too big bury the relevant sentence in noise. There is no universal best size, so test with your own material.
- **Close but wrong.** "Near in meaning" is not always "correct". A passage about returning a *product* can sit close to a question about returning to *work*, depending on the model and the wording.
- **Exact terms.** Embeddings can be weaker than keyword search at precise strings such as a part number. Many real systems combine both approaches.
- **Out-of-date or missing content.** If the answer is not in the stored chunks, retrieval will still return the closest things, which are not the answer. Good systems let the assistant say "I could not find that".
- **The embedding model matters.** The map is only as good as the model that made it, and embeddings from different models are not interchangeable. Switch models and you must re-embed everything.

## How to know if yours is working

Do the unglamorous thing: write twenty or thirty real questions, note which passage should answer each, and check whether it shows up in the top few results. That small test set will teach you more than any theory, and it lets you see whether a change made things better or worse.

## The library, one more time

Keyword search is the index at the front desk. Embedding-based search is the librarian who knows what you mean. The best libraries have both, and a person at the desk to double-check.

If terms like *vector*, *chunk*, or *RAG* still feel slippery, the [glossary](/workshop/glossary) breaks each one down on its own page.`,
  },
  {
    slug: "what-an-ai-agent-means-and-doesnt",
    title: "What an 'AI Agent' Means (and Doesn't)",
    category: "explainer",
    excerpt:
      "'Agent' is used loosely and often to sell things. Here is a grounded definition, how agents differ from ordinary chatbots and fixed workflows, and what makes them hard to trust.",
    tags: ["agents", "tools", "fundamentals"],
    featured: false,
    published_at: "2026-11-25T14:00:00Z",
    content: `Few words in AI are used as loosely as "agent". It can mean anything from a chatbot with a fancy name to a system that books travel and writes software. Let us pin it down so you can read the claims with a clear head.

## A working definition

In most practical writing, an **AI agent** is a language model running in a loop with access to **tools**, working toward a goal. The loop looks like this:

1. The model is given a goal and the current situation.
2. It decides on a next step, often by choosing a tool to use (search the web, read a file, run a calculation, send a request).
3. The tool runs and the result is fed back to the model.
4. The model looks at the result and decides what to do next.
5. Repeat until it decides it is done, or until something stops it.

The important word is *decides*. In an ordinary chat, the model produces one reply. In an agent, the model chooses actions and reacts to what happens.

## Agents versus workflows

It helps to separate two things that often get lumped together:

- A **workflow** is a fixed sequence of steps that *you* designed. For example: take an email, summarise it, classify it as urgent or not, draft a reply. Some of the steps use a language model, but the path is decided in advance.
- An **agent** chooses its own path. Given "find me three suppliers and compare them", it decides what to search, which pages to open, and when it has enough.

Many practitioners treat this as a useful dividing line, and it points to a sensible rule: **if a fixed workflow can do the job, use a fixed workflow.** It is cheaper, faster, easier to test, and more predictable. Reach for an agent when the steps genuinely cannot be known ahead of time.

## What an agent is not

- **Not a mind with goals of its own.** It pursues the goal you gave it, using patterns learned in training. It does not want things.
- **Not reliably correct.** It is built from the same models that can make things up, so every step has a chance of error.
- **Not a guarantee of autonomy.** A good deal of what is marketed as an agent is a chatbot with one or two tools attached. That is fine, but it is worth knowing which you are looking at.

## Why agents are harder than they look

**Errors compound.** If each step in a ten-step task is right most of the time, the chance that all ten are right is noticeably lower. A small early misunderstanding can send the whole run in the wrong direction.

**They can loop or wander.** Without limits, an agent can repeat itself, chase irrelevant details, or run up costs.

**Tools have consequences.** Reading a file is low risk. Sending an email, deleting data, or spending money is not. The more power the tools give, the more care you need.

**They can be manipulated.** If an agent reads a web page or document, text inside it might try to give the agent instructions (an issue often called *prompt injection*). An agent that treats everything it reads as trustworthy is easy to mislead.

**They are hard to test.** The same goal can produce different paths on different runs, so you evaluate outcomes over many examples, not a single demo.

## How careful builders respond

Good agent designs tend to share a few habits:

- **Narrow scope.** A focused agent with a handful of well-described tools beats a general one with dozens.
- **Least privilege.** Give it only the access the job needs; start with read-only.
- **Human approval for risky actions.** Let it draft the email; a person presses send.
- **Limits.** A cap on steps, time, and spend, plus a clear way to stop.
- **Logs.** A readable record of what it did and why, so you can review and debug.
- **Checkpoints.** For long tasks, have it summarise progress so mistakes are caught early.

## Questions to ask when someone says "agent"

- What tools can it use, and what can those tools change?
- Who approves the consequential steps?
- How was it tested, and on how many realistic cases?
- What happens when it gets stuck or is wrong?

A good answer sounds specific and a little humble. A vague answer full of grand words is your cue to ask more.

## The short version

An agent is a model in a loop with tools, choosing its own next steps. That makes it flexible and also harder to trust. Start with the simplest thing that works, add autonomy only where you need it, and keep a person in charge of anything that matters.`,
  },
  {
    slug: "a-beginners-map-to-learning-ai-development",
    title: "A Beginner's Map to Learning AI Development",
    category: "how-to",
    excerpt:
      "No prerequisites assumed. A staged route from using AI tools well, to calling a model from code, to building and testing small projects, with advice on what to skip for now.",
    tags: ["learning-path", "beginners", "development"],
    featured: false,
    published_at: "2026-12-02T14:00:00Z",
    content: `"I want to learn AI" can mean ten different things, and the internet will happily point you at all ten at once. Here is a calm route for someone who wants to **build things with AI**, not necessarily research it. It is a map, not a schedule. Move at your own pace, and spend as long as you need on each stage.

## Stage 1: Use the tools deliberately

Before writing any code, spend some time as a thoughtful user. Pick a task you actually care about (planning, writing, studying, data cleanup) and use an assistant for it every day for a while. As you go:

- Notice where it shines and where it fails.
- Try the habits from the article on asking better questions.
- Collect the unfamiliar words you meet and look them up. The vocabulary is the first wall for most beginners, and it comes down faster than you expect.

**You are ready to move on when** you can explain, in your own words, why an assistant sometimes invents facts and what you do about it.

## Stage 2: Get comfortable with a programming language

Most AI tooling is easiest to reach from Python, and many tutorials assume it. You do not need to become an expert. Aim for the basics: variables, lists and dictionaries, functions, loops, reading and writing files, installing a package, and reading an error message without panic. JavaScript or TypeScript is also a perfectly good choice if you already lean toward web projects.

**You are ready to move on when** you can write a small script that reads a text file and does something useful with it, and you can fix most of your own errors with a search and a bit of patience.

## Stage 3: Talk to a model from code

Now call a language model through an API (the programming interface a provider offers). Your first goals are simple:

- Send a prompt and print the reply.
- Add a system message that sets the behaviour.
- Pass in text from a file and ask for a summary.
- Ask for structured output (for example, a list of fields in a fixed format) and check that your code can read it.

Keep your key out of your code and out of any public repository. Learn how limits, costs and errors work for the provider you choose, because they differ and change.

## Stage 4: Build small, real things

Projects teach faster than courses. Some good first builds:

- A summariser for articles or meeting notes.
- A study helper that quizzes you from your own notes.
- A question-and-answer tool over a handful of your own documents (this is where embeddings and retrieval come in; see the article on embeddings).
- A tool that sorts messages into categories.

Keep each project small enough to finish. A finished small project teaches more than an abandoned ambitious one.

## Stage 5: Learn to test

This is the stage many people skip, and it is where good builders separate themselves. AI outputs vary, so you need a way to tell whether a change helped:

- Write down 20 to 30 realistic inputs and what a good answer looks like.
- Run your tool on all of them after every meaningful change.
- Read the failures. They tell you what to fix.

Even this simple habit puts you ahead of a lot of demos.

## Stage 6: Understand what is under the hood

When the practical side feels comfortable, build a high-level picture of how models are trained and why they behave as they do: what training data is, what a parameter is, what fine-tuning changes, what an embedding is. You can get a lot out of this with intuition alone. Deeper study (linear algebra, probability, calculus basics, how neural networks learn) is rewarding if you want to go further, and you can pick it up in proportion to your curiosity.

## Stage 7: Tools, agents, and safety

Once you can build a reliable single-step tool, explore letting a model use tools and take multiple steps. Study the risks as you do: mistakes that compound, permissions, handling untrusted text, privacy of the data you send. Build in human approval wherever the stakes are real.

## What to skip, for now

- **Chasing every new release.** The names and rankings change constantly. The concepts underneath change slowly. Learn the concepts.
- **Huge, expensive setups.** You can learn a great deal with small projects and modest tools.
- **Tutorial hopping.** Finish one thing before starting another.
- **Comparing yourself with experts.** They have had years. You have today's project.

## Habits that make everything easier

- Keep a notes file of terms, mistakes and what fixed them.
- Read error messages slowly. They usually say what is wrong.
- Build in public if you like, or privately if you prefer. Either works.
- Ask an assistant to explain code you do not understand, and then check the explanation by running experiments.
- Take breaks. Confusion often resolves overnight.

## A final thought

You do not need permission, a degree, or a perfect plan. You need a small project, a curious attitude, and a willingness to be confused for a while. The [glossary](/workshop/glossary) is there for the words, and the [courses](/workshop/courses) are there when you want guided steps.`,
  },
  {
    slug: "how-i-teach-start-from-the-lingo",
    title: "How I Teach: Start from the Lingo",
    category: "opinion",
    excerpt:
      "A short, plain note on the approach behind my AI tutoring and courses: why I begin with the words, one idea at a time, and make room for 'I don't know'.",
    tags: ["teaching", "approach", "lingo"],
    featured: false,
    published_at: "2026-12-08T14:00:00Z",
    content: `This is a note about approach, not a résumé. If you are wondering what it is like to learn AI with me, this is the honest outline of how I like to teach.

## Why I start with the words

Most people do not struggle with AI because the ideas are too hard. They struggle because the *vocabulary* arrives all at once: tokens, embeddings, fine-tuning, RAG, agents, context windows. Each term sounds like it assumes the others. After a few minutes of that, it is easy to conclude "this is not for me".

So I start with the lingo. Not to be pedantic, but because a word you understand is a handle you can pick up, and a word you are bluffing is a weight you carry around. When the vocabulary clicks, the articles, documentation and videos that felt like fog start to make sense on their own.

## One idea at a time, in two passes

When I introduce a concept I try to give it twice:

1. **The everyday picture.** An analogy from ordinary life, such as the librarian who understands what you mean, or the desk that can only hold so many papers.
2. **The precise version.** The actual term and what it means technically, including where the analogy stops being true.

The first pass makes it stick. The second makes it accurate. Skipping the first loses people; skipping the second leaves misconceptions that bite later.

## Build something small early

Understanding settles in when you use it. I like getting to a tiny working thing quickly: a script that calls a model, a little tool that answers questions from a few documents. It does not need to be impressive. It needs to be yours, because the moment something you made behaves oddly is the moment the concepts become real.

## "I don't know" is allowed

AI moves quickly and nobody knows all of it. I would rather say "I am not sure, let's check" than pretend. That habit is not a weakness of teaching, it is the core skill of working with these tools: noticing the edge of what you know and verifying beyond it. If I model it, it is easier for you to do the same.

## Check understanding by explaining back

One of the best tests of whether something has landed is whether you can explain it in your own words to someone else. I often ask people to do exactly that, gently, because it shows both of us where the fuzzy parts are. Fuzzy is fine. It is information.

## Tools are not the point

Products and model names change quickly. The ideas underneath change slowly. I try to teach the durable ideas (what a model is, how context works, how to check an output) so that you can pick up whatever tool is current without starting over.

## Honest about limits

I would rather tell you what these systems cannot do reliably than oversell them. That includes the ways they make things up, the privacy questions around the data you put into them, and the cases where you should not use them at all. Trusting a tool well means knowing when not to trust it.

## What I do not do

- I do not promise a transformed career in a weekend.
- I do not hide behind jargon.
- I do not treat questions as interruptions. The question you are embarrassed to ask is usually the one that unlocks the topic.

## If you would like to learn together

You can start on your own with the [glossary](/workshop/glossary), which explains the terms in the same plain-English spirit, or look at the [courses](/workshop/courses). If you would prefer to work through things with someone, the [tutoring page](/workshop/tutoring) explains how that works.

Whatever route you take: be curious, be patient with yourself, and begin with the words.`,
  },
];
