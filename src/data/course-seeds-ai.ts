/**
 * The first Workshop course: AI Foundations. Seeded into Supabase by scripts/seed-ai-course.mjs
 * (idempotent by slug). Lesson `content` uses the markdown subset rendered by <Prose />:
 * ## / ### headings, paragraphs, - and 1. lists, > quotes, **bold**, *italic*.
 *
 * Content policy: teach durable concepts. No product/model names, benchmarks, prices or release
 * dates, which go stale. Claims about how the technology behaves are hedged where honest people
 * disagree.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const AI_COURSE: CourseSeed & { wing: "tech" } = {
  title: "AI Foundations: Understanding Modern AI in Plain English",
  slug: "ai-foundations",
  description:
    "A calm, jargon-light introduction to modern AI: what it is, how language models work, what they do well and badly, how to use them with good habits, and how AI products get built. No maths, no code, no hype. Just a solid map you can build on.",
  level: "beginner",
  duration_weeks: 3,
  price_usd: 0,
  featured: true,
  wing: "tech",
};

export const AI_LESSONS: LessonSeed[] = [
  {
    title: "What AI Actually Is (and Isn't)",
    slug: "what-ai-actually-is",
    description:
      "Untangle the buzzwords: AI, machine learning, deep learning and generative AI, and what they have in common.",
    duration_minutes: 14,
    content: `## Start with the word itself

"Artificial intelligence" is one of the most stretched phrases in technology. It is used for everything from a spam filter to a chatbot to a science-fiction robot. Before anything else, it helps to know that **AI is a broad label for software that does tasks we would normally associate with human thinking**: recognising speech, translating languages, spotting patterns, writing text, making recommendations.

Notice what that definition does not say. It does not say the software *understands* anything the way you do, and it does not say it is conscious or has goals of its own. Those are separate, much harder questions, and honest experts disagree about them. For this course we will stay practical: what do these systems *do*, and how should we work with them?

## Rules versus learning

For decades, most software worked by **explicit rules** written by people. If the email contains these words and comes from an unknown sender, mark it as spam. This works well when the rules are clear, and badly when they are not. Try writing rules that reliably tell a photo of a cat from a photo of a dog. You would never finish.

**Machine learning** takes a different route. Instead of writing the rules, you show the software many examples and let it work out the patterns itself. Give it thousands of labelled photos of cats and dogs, and it adjusts its internal settings until it gets good at telling them apart, including on photos it has never seen.

That is the heart of it: **machine learning is software that improves at a task by finding patterns in data, rather than by being given step-by-step instructions.**

## The layers of the onion

These terms nest inside each other, and people often mix them up.

- **Artificial intelligence** is the widest circle: any technique for getting computers to do tasks that seem intelligent.
- **Machine learning** is a large part of modern AI: systems that learn from data.
- **Deep learning** is a kind of machine learning that uses *neural networks* with many layers. It is behind most of the recent progress in images, speech and text.
- **Generative AI** is a family of systems, usually built with deep learning, that *produce* new content: text, images, audio, code.

So a chatbot is generative AI, which is deep learning, which is machine learning, which is AI. A spam filter might be machine learning without being deep learning. A simple rule-based chess program is AI in the old sense, with no learning at all.

## A neural network, without the maths

You will hear "neural network" constantly. The name comes from a loose inspiration from the brain, but it is better to think of it as **a very large collection of adjustable numbers arranged in layers**. Information goes in one end (say, the pixels of a photo), passes through the layers, and an answer comes out the other end (say, "probably a cat").

Training is the process of nudging those numbers, millions or billions of times, so the answers get better. Nobody sits down and chooses the numbers. They emerge from the training. This is why these systems can be powerful and also hard to explain: even their builders cannot usually point to one number and say "this is where it knows about cats".

## Three flavours of learning

You do not need the details, but the names are useful.

1. **Supervised learning**: learning from examples that come with the right answer (photos labelled "cat" or "dog").
2. **Unsupervised learning**: finding structure in data with no labels, such as grouping customers who behave similarly.
3. **Reinforcement learning**: learning by trial and error, guided by rewards, such as a system that learns to play a game by trying moves and seeing what scores well.

Modern language models combine several of these ideas, which we will meet in the next lesson.

## What AI is not

A few common misunderstandings are worth clearing up early.

- **It is not a database of facts.** Most of today's AI systems do not look things up in a tidy store of truths. They generate answers based on patterns.
- **It is not magic, and it is not human.** It can sound human because it learned from human writing. That is a very different thing from thinking like a human.
- **It is not one thing.** The system that recommends videos, the one that transcribes a meeting and the one that writes an essay may share some ideas and little else.
- **It is not finished.** The tools change quickly. The *concepts* in this course change far more slowly, which is why we focus on them.

You may also see the phrase **artificial general intelligence**, meaning a hypothetical system that matches human flexibility across almost any task. Whether, when or how that might happen is hotly debated. It is not needed to understand or use the tools that exist today, so we will leave it aside.

## Try it and reflect

1. List three pieces of software you used this week that might involve machine learning (a map app, a photo gallery, a shopping suggestion). For each, what do you think it learned from, and what is it trying to predict?
2. Write down, in your own words, the difference between a rule and a pattern learned from examples.
3. Which of the terms in this lesson did you already half-know, and which ones felt fuzzy? Make a short list. You will meet most of them again, and the glossary at /workshop/glossary has plain-English entries for them all.

There are no wrong answers here. The aim is simply to replace a vague sense of "AI" with a handful of clear pictures you can hang new ideas on.`,
  },
  {
    title: "How Language Models Work, Without the Maths",
    slug: "how-language-models-work",
    description:
      "Tokens, training and prediction: the simple core idea behind chatbots and writing assistants.",
    duration_minutes: 16,
    content: `## The big idea in one sentence

A **large language model**, often shortened to LLM, is a system trained on a huge amount of text to do one deceptively simple thing: **predict what comes next**.

Give it "The cat sat on the" and it will tend to continue with "mat" or "sofa" rather than "volcano". Do that prediction one small piece at a time, feeding each new piece back in, and you get sentences, paragraphs and whole conversations. Everything else people find impressive about these systems grows out of that one skill, practised at enormous scale.

## Tokens: the pieces it reads

Models do not read letters or whole words the way we do. They read **tokens**: small chunks of text. A token might be a whole common word, part of a longer word, a punctuation mark or a space. As a rough guide in English, a token is often about three-quarters of a word, though this varies by language and by tool.

Why does this matter to you?

- Limits and costs are usually measured in tokens, not words.
- Odd behaviour, such as trouble counting letters in a word, often traces back to the model seeing chunks rather than individual characters.
- Unusual words, names or other languages can take more tokens to express.

Search the glossary at /workshop/glossary for "token" when you want a quick refresher.

## Training: learning from text

Before a model can chat, it goes through **pre-training**. It is shown vast quantities of text and, over and over, asked to predict the next token. When it guesses wrong, its internal numbers (its **parameters**) are adjusted slightly so the next guess is a little better. Repeat that an astronomical number of times and the model absorbs the patterns of language: grammar, style, common facts, ways of reasoning that appear in text, even the shape of a good recipe or a legal clause.

Two honest caveats:

- **It learns patterns, not a list of verified facts.** If a mistake appears often in its training text, the pattern may be learned too.
- **Its knowledge has an edge.** The training text stops at some point, often called a *knowledge cutoff*. Anything after that is simply not in the model unless the tool gives it a way to look things up.

## From text predictor to helpful assistant

A model that only predicts text is not yet a good assistant. Ask it a question and it might continue with *more questions*, because that is what often follows a question on the web. So builders add further stages. The details differ between organisations, but a common outline is:

1. **Instruction tuning**: training on examples of requests paired with good answers, so it learns to respond to what you asked.
2. **Learning from feedback**: people (and sometimes other systems) compare or rate answers, and the model is nudged toward the ones judged more helpful, honest and safe. You will hear the term *reinforcement learning from human feedback*.
3. **Safety and policy work**: additional training, filters and rules to reduce harmful output.

None of this gives the model a perfect sense of truth. It shapes *style and behaviour*: polite, structured, willing to help. That is why an assistant can be fluent and confident even when it is wrong.

## What happens when you send a message

When you type a message, the tool packages your text (plus any hidden instructions and earlier conversation) and sends it to the model. The model then:

1. Breaks the text into tokens.
2. Works out, for the next position, how likely each possible token is.
3. Picks one, usually with a little controlled randomness, and adds it to the text.
4. Repeats until it decides it has finished.

That randomness is why you can ask the same question twice and get slightly different answers. Many tools let advanced users adjust it; it is often called *temperature*. Lower means more predictable, higher means more varied.

## The context window: its working memory

A model can only consider a limited amount of text at once: your messages, its replies and any documents you gave it. That limit is the **context window**. If a conversation or document is too long, older parts may drop out of view, and the model can seem to "forget". It does not remember you between separate conversations unless the product has been built to store notes about you, and even then it is the product doing the remembering, not the model's training.

## So does it "understand"?

This is one of the most debated questions around. Reasonable people disagree. What we can say safely is this:

- These systems are very good at **producing text that fits the pattern of the conversation**.
- That often looks like understanding, and for many everyday tasks the difference may not matter.
- It also means they can produce **plausible nonsense**, which we explore in the next lesson.

You do not have to settle the philosophy to use the tools well. You only have to remember what they are doing underneath: predicting plausible continuations, shaped by training toward being helpful.

## Try it and reflect

1. Open any AI assistant you have access to and ask a factual question you already know the answer to. Then ask it again in a slightly different way. Did the answers differ? In what ways?
2. Paste in a short paragraph and ask it to continue the text. Notice how it matches your tone. What does that tell you about "predicting what comes next"?
3. Explain to a friend, in two or three sentences and without jargon, how a language model is trained. If you get stuck, that is the part to revisit.`,
  },
  {
    title: "What AI Is Good At, and Where It Goes Wrong",
    slug: "strengths-and-failures",
    description:
      "Hallucinations, bias and overconfidence: why a fluent answer isn't always a correct one, and how to spot trouble.",
    duration_minutes: 16,
    content: `## Two true things at once

AI assistants can be **remarkably useful** and **confidently wrong**, sometimes in the same answer. Holding both ideas together is the single most valuable habit you can build. If you only believe the first, you get burned. If you only believe the second, you miss out on a lot of help.

This lesson is a tour of both sides.

## Where these tools tend to shine

Based on how they work, language models are usually strong at tasks that are about **language and patterns** rather than strict accuracy.

- **Drafting and rewriting.** Turning rough notes into a clear email, changing tone, shortening, expanding.
- **Summarising** text you give them, especially when you check the summary against the source.
- **Explaining ideas** in different ways, at different levels, with analogies.
- **Brainstorming.** Offering lists of options, names, angles or questions you had not considered.
- **Structuring.** Outlines, tables, study plans, checklists.
- **Translating and transforming** between formats, languages or styles.
- **Helping with code**, where outputs can be tested and run.

A good rule of thumb: they are strongest when you can **quickly judge the result yourself** and when a good-but-imperfect first draft is already valuable.

## Hallucination: plausible but false

The best-known failure is the **hallucination**: the model states something that sounds right but is invented. It might cite a book that does not exist, quote a person who never said the words, or describe a feature a product does not have.

Why does this happen? Remember that the model predicts *plausible* text. If it has not got a solid pattern for the answer, it does not naturally stop and say so. It continues with something that fits. The result reads exactly as fluently as a true answer, which is what makes it dangerous.

Hallucinations are more likely when:

- You ask about **obscure or very specific details**: exact dates, page numbers, statistics, quotations.
- You ask about **recent events** past the model's training.
- You ask for **sources**. Made-up references are a classic example.
- The question has a **false assumption built in**, and the model goes along with it.

Builders are working on reducing this, and it does vary between tools. But the possibility has not gone away, so build the habit of checking rather than hoping it is fixed.

## Confident is not the same as correct

Humans use confidence as a clue to reliability. With these systems that clue is broken. A model's tone is shaped by training toward sounding helpful and clear, not by how sure it really is. You will see plenty of cases where the delivery is smooth, the structure is neat and the content is wrong.

Some related patterns to watch for:

- **Sycophancy.** A tendency to agree with you or flatter you. If you push back on a correct answer, some systems will cave and "correct" themselves into a wrong one.
- **Inconsistency.** Asking the same thing twice can produce different answers.
- **Shaky arithmetic and counting.** Models can stumble on multi-step maths, counting items or letters, and precise logic, unless they are connected to a calculator or code tool.
- **Missing context.** The model only knows what is in the conversation. It does not know your company's policies, your school's rules or what happened last week.

## Bias: learned from us

Models learn from human writing, and human writing contains stereotypes, gaps and imbalances. Some voices, languages and perspectives are over-represented; others barely appear. The effects can show up as:

- Stereotyped assumptions in descriptions or examples.
- Better performance in some languages and dialects than others.
- Skewed suggestions when asked about people, hiring, health or law.

Builders try to reduce this, but it cannot be wished away. The practical response is **awareness**: treat outputs about people and sensitive subjects with extra care, and never let a model be the only judge of a person.

## A simple checking routine

You do not need to distrust everything. You need a proportionate routine, and the effort should rise with the stakes.

1. **Ask yourself what happens if this is wrong.** A party-name idea can be wrong with no cost. A medication detail, a legal deadline or a number in a report is another matter.
2. **Check anything checkable.** Names, dates, figures, quotations, links. Search for the claim from a trustworthy source.
3. **Ask for reasoning or sources, then verify them.** The answer to "how do you know?" can itself be invented, so look the source up yourself.
4. **Cross-check important points** with a second source or an expert.
5. **Use your own knowledge.** If something feels off, it often is.

## Try it and reflect

1. Ask an assistant for three books on a niche topic you know well, with authors. Check whether each one exists. What did you find?
2. Give it a short passage and ask for a summary. Then compare the summary against the original line by line. Did it add, drop or distort anything?
3. Think of one task in your life where an imperfect first draft would be very useful, and one where an error would be costly. How would your level of checking differ?

The goal is not suspicion, it is calibrated trust: leaning on these tools where they are strong, and verifying where it matters.`,
  },
  {
    title: "Using AI Assistants Well",
    slug: "using-ai-assistants-well",
    description:
      "Practical habits for clear prompts, useful context, iteration and checking, with no tricks or magic words required.",
    duration_minutes: 16,
    content: `## There are no magic words

You will find plenty of advice online promising secret prompts that unlock hidden powers. Mostly, that is marketing. The truth is more ordinary and more useful: **an assistant works best when you communicate the way you would brief a capable colleague who has never met you.**

Imagine handing a task to a smart new helper on their first day. They do not know your situation, your audience, your preferences or what "good" looks like. If you say only "write something about our product", you will get something generic. If you explain, you will get something useful. Prompting is mostly that.

## The ingredients of a good request

You rarely need all of these, but thinking through them improves almost any request.

- **The task.** What do you want done? Be specific about the verb: summarise, critique, outline, rewrite, compare, explain.
- **The context.** Who is this for? What is the situation? What has already been tried? Paste in the relevant material rather than describing it from memory.
- **The audience and tone.** "For a nervous beginner", "for busy managers", "friendly but professional".
- **The format.** A bulleted list, a table, three options, a two-paragraph reply, a step-by-step plan.
- **The constraints.** Word count, things to avoid, facts it must stick to.
- **What good looks like.** Sometimes an example is worth a paragraph of description. Show a sample you like.

Compare two requests. First: "Write a message to my landlord." Second: "Write a short, polite email to my landlord. The heating has been broken for two weeks and I reported it by phone on the first of the month. I want a repair date confirmed this week. Keep it under 120 words, firm but not angry." The second takes thirty seconds longer to write and saves ten minutes of fixing.

## Give it the source material

Models are far more reliable when the facts are *in the conversation* than when they have to recall them from training. If you want a summary, paste the text. If you want advice about a document, supply the document. If you want it to follow your style, include a sample.

You can also tell it to **stick to what you provided** and to say when something is not covered. That does not make it perfect, but it reduces invention.

## Treat it as a conversation

Your first answer is a draft, not a verdict. Good users iterate.

- **Refine:** "Shorter, and drop the second paragraph."
- **Redirect:** "That is too formal. Make it sound like a friendly neighbour."
- **Ask for options:** "Give me three different openings."
- **Ask it to ask you:** "Before you start, ask me any questions you need to do this well." This is a surprisingly strong habit.
- **Ask for a critique:** "What is weak about this plan? What am I missing?"

If a conversation has wandered or gone wrong, starting a fresh one with a better first message often beats trying to repair the old one.

## Let it work in steps

For bigger tasks, break the work up. Ask for an outline first, agree on it, then ask for sections one at a time. You stay in control of the direction, and it is easier to spot where things go off course. You can also ask it to *show its reasoning* on a problem, which makes errors easier to catch. Just remember that an explanation that looks reasonable is not proof of a correct answer.

## Know when to stop and check

Everything from the last lesson still applies. A well-written prompt improves the odds, but it does not turn a language model into an oracle. Build checking into your routine:

- Read the output critically before you use it. Do not paste it unread into an email or an assignment.
- Verify facts, figures, names and quotations.
- Run and test any code or formulas you use.
- Keep the final decision and the final wording yours.

## Using it as a learning partner

One of the best uses, if you are learning, is as a patient explainer. Ask it to explain an idea simply, then in more depth. Ask it to quiz you. Ask it to explain why you got a practice question wrong. Ask for another analogy when the first did not land.

The key is to use it to **think more**, not to think less. If you only ask for finished answers, you skip the effort that actually builds understanding. A good test is whether you could explain the result to someone else without the assistant in the room.

## A tiny prompt template

If you want a starting structure, this works for a surprising range of tasks:

> I need help with [task]. Here is the context: [situation and any pasted material]. The audience is [who]. Please give me [format], in a [tone] tone, within [limits]. Before you begin, tell me if anything is unclear.

Treat it as scaffolding, not a rule.

## Try it and reflect

1. Pick a real task from your week. Write a one-line request for it, then rewrite it using three or more of the ingredients above. Run both and compare.
2. Ask an assistant to ask *you* clarifying questions before it starts a task. What did it ask that you had not thought of?
3. Choose something you are trying to learn and ask for a quiz on it. Where did you feel confident, and where did you stumble?`,
  },
  {
    title: "Using AI Responsibly",
    slug: "using-ai-responsibly",
    description:
      "Privacy, copyright awareness, honesty with others, human oversight, and knowing when not to use AI at all.",
    duration_minutes: 16,
    content: `## Power with consequences

Using a helpful tool is easy. Using it *well* means also thinking about people beyond yourself: the person whose data you paste in, the reader who trusts your work, the colleague who could be affected by an automated decision. This lesson is not about fear or rules for their own sake. It is about a handful of habits that protect you and others.

A note before we begin: this is general education, **not legal, medical or professional advice**. Laws and policies differ between countries, organisations and tools, and they keep changing. When the stakes are real, check the actual rules that apply to you.

## Privacy: be careful what you type

When you enter text into an online AI tool, it is sent to a service run by a company. What happens to it next depends on the product, its settings and its terms. Some tools may store conversations. Some may use them to improve their systems unless you opt out. Business and education versions often have different rules from free consumer ones.

Sensible habits:

- **Do not paste in things you would not post publicly** unless you have checked how the tool handles data and you are allowed to use it that way.
- **Leave out personal details** about yourself and others: full names, addresses, health information, financial details, passwords.
- **Never share other people's confidential information**, such as client records, student work or private messages, without permission and an approved tool.
- **Learn where the settings are**: whether chat history is saved, and whether you can opt out of training.
- **Follow your workplace or school policy.** If there is not one, ask.

A useful test is to imagine the text appearing on a screen in front of the person it is about. Would that feel fine?

## Honesty about AI's role

If an assistant helped you write something, who needs to know? It depends. Using it to tidy grammar is rarely a big deal. Submitting an essay or a report as entirely your own work when you did not write it can break a rule, or break trust. Expectations differ across schools, publishers and employers.

A simple principle: **do not let people believe something false about who did the work or where the information came from.** When in doubt, follow the stated rules, and if there are none, lean toward being open. Taking responsibility matters too. If it goes out under your name, you own what it says, errors included.

## Copyright and ownership: stay aware

Questions about AI and copyright are unsettled and handled differently around the world. They include whether the material used to train models was used fairly, who owns AI-generated output, and what happens if an output closely resembles existing work.

Without giving legal advice, a few practical habits help:

- **Do not ask a tool to copy** a specific living creator's work or style in order to pass it off as theirs.
- **Do not assume generated material is free to use** for every purpose. Check the tool's terms.
- **Credit and verify.** If you use a quotation or fact, trace it to a real source and credit that.
- **If it matters commercially, ask a professional** who knows your region.

## Consent and other people

Be thoughtful about using AI to create or alter images, voices or text that involve real people. Making a convincing fake of someone, without their knowledge, is hurtful and in many places may be unlawful. Likewise, using AI to profile people, track them or make decisions about them calls for extra care and often for explicit rules.

## Keep a human in the loop

The more serious the consequences, the more important it is that **a person stays accountable**. A model can suggest, summarise and draft. It should not be the sole decision-maker about someone's job, health, money, legal situation, grades or safety.

Practical questions to ask:

- What is the worst thing that happens if this output is wrong?
- Who checks it, and are they qualified to?
- Can the affected person ask a human to review the decision?

## When *not* to use AI

Good judgement includes knowing when to put the tool down.

- **When the work is the learning.** If a task exists to build your skill, doing it yourself may be the whole point.
- **When privacy forbids it.** Confidential material and unapproved tools do not mix.
- **When accuracy is critical and checking is hard.** If you cannot verify the result, do not rely on it.
- **When a human connection matters.** A condolence message or an apology often means more if it is truly yours.
- **When it is simply not better.** Sometimes a quick search, a calculator or a phone call is faster and more reliable.

## A word on impact

These tools use real computing resources and have wider effects on work and society. Thoughtful people disagree about how large those effects are and how they should be managed. You do not need to resolve that to start. It is enough to stay curious, notice the trade-offs and make considered choices rather than automatic ones.

## Try it and reflect

1. Find the privacy or data settings in an AI tool you use. What did you learn that you did not already know?
2. Write your own short "personal policy": three kinds of information you will never paste into an AI tool.
3. Think of one decision at work, school or home where you would want a human to always have the final say. Why that one?`,
  },
  {
    title: "How AI Products Get Built",
    slug: "how-ai-products-get-built",
    description:
      "APIs, retrieval, agents and evaluation, explained conceptually, so you can follow how real AI tools are put together.",
    duration_minutes: 17,
    content: `## Behind the chat window

When you use an AI product, there is usually far more going on than a single model answering a single question. This lesson opens the hood, without any code, so that terms you hear in the news and at work stop sounding like fog. We will cover the common building blocks and the problems each one solves.

## Using a model through an API

Most organisations do not train a giant language model from scratch. It is extraordinarily expensive and specialised. Instead, they **use a model that someone else trained, through an API**: a way for one piece of software to send a request to another and get a reply.

In simple terms, the product sends the model a bundle of text, gets text back, and shows it to you or uses it in some other way. Charges are commonly based on how much text goes in and out, which is why tokens matter to the people paying the bill.

Because the model is a component, a good product can swap it for another, mix several, or choose a smaller and cheaper one for easy tasks.

## The hidden instructions

Many products add a **system prompt**: instructions that sit in front of every conversation, invisible to the user. They set the assistant's role, tone, rules and boundaries ("You are a helpful support assistant for this company. Do not discuss pricing."). A lot of what makes one AI product feel different from another is this layer plus the surrounding design.

## The knowledge problem, and retrieval

Recall two limits from earlier lessons: models have a knowledge cutoff, and they do not know your private information. How do products get around that?

The most common answer is **retrieval-augmented generation**, usually shortened to **RAG**. The idea is straightforward:

1. Gather the documents you care about: policies, manuals, notes, web pages.
2. When a question comes in, **find the most relevant passages**.
3. Put those passages into the prompt along with the question, and ask the model to answer *using them*.

It is like letting an assistant look in a filing cabinet before answering, instead of trusting memory. It generally improves accuracy and lets the system cite where an answer came from, though it does not eliminate mistakes. The retrieval step can pull the wrong passages, and the model can still misread the right ones.

## Embeddings: finding meaning, not just words

How does the system find the *relevant* passages? Ordinary search matches exact words. A better approach uses **embeddings**: a way of turning text into a list of numbers that captures its *meaning*, so that pieces of text about similar things end up numerically close together. A question about "getting a refund" can then match a passage titled "Returns policy" even if the words differ.

The numbers are stored in what is often called a **vector database** or search index, built to find the nearest matches quickly. You do not need to see the numbers. You only need the picture: **meaning becomes position, and search becomes "who is nearby?"**

## Tools and agents

On its own, a language model can only produce text. Products can give it **tools**: the ability to ask for a calculator, search the web, look up a record, send a message or run code. The model decides when a tool would help, the software runs it, and the result goes back into the conversation.

An **agent** is a design in which the model works in a loop: it looks at a goal, decides on a step, uses a tool, looks at the result, and decides what to do next, until it judges the job done. Done well, this can handle multi-step tasks. Done carelessly, it can wander, repeat itself, run up costs or take actions nobody wanted. That is why responsible designs add limits, checkpoints and human approval for anything consequential.

## Prompting, retrieval or fine-tuning?

Builders often face a choice about how to make a model fit their needs.

- **Better prompting**: clearer instructions and examples. Cheapest and fastest. Try this first.
- **Retrieval (RAG)**: feed in the right information at the moment it is needed. Best for facts that change or are private.
- **Fine-tuning**: giving the model additional training on your own examples so its style or behaviour shifts. Useful for consistent formats and tone, less so for keeping facts up to date.

A common beginner mistake is reaching for the most complicated option first.

## Evaluation: how do you know it works?

This is the part newcomers underestimate. Because model outputs vary, you cannot test an AI feature like an ordinary calculator, where one check settles it. Teams build **evaluations**: collections of realistic test questions with notes on what a good answer looks like, run again whenever something changes. They combine automated checks with human review, and they keep watching real-world use after launch for new failure modes.

A few questions that separate serious products from demos:

- How was this tested, and on what kinds of questions?
- What happens when it is wrong or does not know?
- Who is responsible for fixing mistakes?
- What does it cost, and how fast does it respond?

## Putting it together

Picture a customer-support assistant. A customer types a question. The system retrieves relevant help articles using embeddings, assembles a prompt with the system instructions and those passages, sends it to a model through an API, and checks the reply against some rules. If the matter is complicated, it hands over to a person. Behind the scenes, a team tests and monitors the whole thing. No single piece is magic, and each piece solves a specific problem.

## Try it and reflect

1. Think of an AI feature in an app you use. Can you guess which building blocks it might use: retrieval, tools, a system prompt?
2. Imagine you ran a small business. What private information would an assistant need to answer customer questions, and what should it never see?
3. Write three test questions you would use to check whether a support assistant is trustworthy. What would a good answer look like for each?`,
  },
  {
    title: "Your Learning Map: Lingo, Next Steps and Keeping Up",
    slug: "your-learning-map",
    description:
      "Pull the vocabulary together, choose a next step that suits you, and learn to keep up without the hype.",
    duration_minutes: 14,
    content: `## You know more than you think

If you have worked through this course, you can now explain what machine learning is, how a language model produces text, why it sometimes invents things, how to work with an assistant carefully, what responsible use looks like, and how real products are assembled. That is a stronger foundation than many people who use these tools every day.

This last lesson is a map: the vocabulary gathered in one place, ideas for where to go next, and a way of keeping up with a field that moves quickly without being swept along by every headline.

## The lingo, grouped

It is easier to remember terms when they sit in families.

**The big picture**

- **AI**: the broad label. **Machine learning**: learning from data. **Deep learning**: layered neural networks. **Generative AI**: systems that produce new content.

**How language models work**

- **Token**: a chunk of text the model reads. **Parameters**: the adjustable numbers learned in training. **Pre-training**: the large first stage of learning from text. **Context window**: how much text it can consider at once. **Temperature**: how varied the output is.

**What goes wrong**

- **Hallucination**: plausible but false output. **Bias**: skewed results learned from skewed data. **Sycophancy**: agreeing with you too readily. **Knowledge cutoff**: the edge of what it learned.

**Working with it**

- **Prompt**: what you give it. **System prompt**: hidden standing instructions. **Iteration**: refining step by step. **Human in the loop**: a person stays accountable.

**Building with it**

- **API**: how software talks to a model. **Embedding**: meaning as numbers. **RAG**: retrieve relevant material and give it to the model. **Tools** and **agents**: letting a model take steps. **Fine-tuning**: extra training for a specific style. **Evaluation**: testing quality in an organised way.

The glossary at /workshop/glossary explains each of these in plain English, with examples, and you can search it whenever a term trips you up.

## Choose a next step that fits you

There is no single path. Think about what you actually want.

- **I want to use AI better in my work or studies.** Practise on real tasks. Keep a short note of prompts that worked and mistakes you caught. Build your checking routine until it is automatic.
- **I want to understand the field more deeply.** Read explainers from reputable sources, and try beginner-friendly material on how machine learning works. A little curiosity about data and probability goes a long way, but you do not need advanced maths to start.
- **I want to build something.** Start tiny. A small helper for one task you do often teaches more than a grand plan. If you are new to programming, learn the basics alongside, one step at a time.
- **I want to teach or explain AI to others.** The best test of understanding is explaining it simply. Try teaching one lesson from this course to a friend or relative.
- **I want guidance tailored to me.** One-to-one tutoring can help you work through your own projects and questions. You can find out more at /workshop/tutoring.

## Keeping up without the hype

Headlines about AI swing between miracle and catastrophe. A few habits keep you steady.

1. **Anchor to concepts, not products.** Tool names and features change constantly. Ideas like tokens, retrieval, evaluation and human oversight change slowly. Understanding them lets you make sense of new things quickly.
2. **Ask what is actually being claimed.** Who says so, based on what evidence, and what is being sold? Be especially careful with big numbers, dramatic demos and confident predictions about the future. Nobody can predict it reliably.
3. **Prefer primary and careful sources.** Where you can, read the original announcement or paper summary, plus at least one sceptical or independent view.
4. **Try it yourself.** A short, hands-on test often tells you more than ten opinion pieces.
5. **Notice your own reactions.** If something makes you feel afraid or urgently excited, pause. That is when it is wise to slow down and verify.
6. **Accept that you will not know everything.** Nobody does. Being comfortable saying "I am not sure, let me check" is a strength.

## A word on staying human

The most durable skills around AI are not technical tricks. They are **good questions, clear writing, careful judgement and honesty**: knowing what you want, noticing when something is off, and taking responsibility for what you share. Those were valuable before these tools existed and they matter even more now.

## Final reflection

1. In your own words, write a short paragraph titled "What AI is, and what it is not". Compare it with how you would have described it before starting.
2. List three things you will do differently the next time you use an assistant.
3. Pick one next step from the map above and decide when you will take it. Write the date down.

Thank you for studying with care. When you mark this final lesson complete, your certificate of completion will be ready. It is a record of your study and reflection, not an accreditation, and the best proof of what you have learned is how you use it.`,
  },
];
