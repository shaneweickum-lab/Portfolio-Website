import type { CourseSeed, LessonSeed } from "./course-seeds";

/**
 * Paid course: I Ching: The Complete Course. Seeded alongside the free introductory
 * course. Lesson `content` uses the markdown subset rendered by <Prose />:
 * ## / ### headings, paragraphs, - and 1. lists, > quotes, **bold**, *italic*.
 * All wording is original to this course; no published translation is reproduced.
 */

export const COURSE: CourseSeed = {
  title: "I Ching: The Complete Course",
  slug: "iching-complete-course",
  description:
    "A thorough, practical course in the I Ching, from its history and philosophy to the full craft of consulting it. You will learn the trigrams and all sixty-four hexagrams, cast by the three-coin and yarrow methods, read changing lines and relating hexagrams, work through complete example readings, and build a journaling and daily practice. It treats the book as a tool for reflection and decision-making, with no promises of prediction or supernatural power.",
  level: "intermediate",
  duration_weeks: 8,
  price_usd: 39.99,
  featured: false,
};

export const LESSONS: LessonSeed[] = [
  {
    title: "What the I Ching Is: Text, History and Structure",
    slug: "what-the-i-ching-is",
    description:
      "The Zhouyi and the Ten Wings, the King Wen and Mawangdui orders, and how a divination manual became one of the Five Classics, with history, tradition and belief kept carefully apart.",
    duration_minutes: 30,
    content: `## A book with two lives

The I Ching (also written *Yijing*, and usually translated as *Book of Changes*) has lived two lives at once for about three thousand years. In its first life it was a practical manual for divination: a set of sixty-four figures, each with a brief, cryptic text, consulted by rulers and officials who wanted to weigh a decision. In its second life it became a work of philosophy, studied by people who never cast a single line, who read it as a meditation on timing, character and the way situations unfold.

This course honours both lives. You will learn to consult the book with real technique, and you will learn to read it as a thinking tool with a long intellectual history. Throughout, we will keep three kinds of statement apart:

- **History:** what scholars can establish from texts and archaeology, hedged where they disagree.
- **Tradition:** what practitioners and commentators have taught across the centuries, which may or may not be historically accurate.
- **Personal belief:** what you yourself decide to make of it. Some students feel the book answers them in some mysterious way. Others treat it as a structured mirror. Both are welcome here, and neither is asked of you.

Nothing in this course claims that the I Ching predicts the future. It is a tool for reflection, perspective and decision-making, and its power comes mostly from the quality of attention you bring to it.

## The core text: the Zhouyi

The oldest layer of the book is called the **Zhouyi**, roughly "the changes of Zhou", after the Zhou dynasty. Scholars generally date this core text to the late Western Zhou period. You will often see the ninth century BCE given, sometimes earlier, and the exact dating is debated. Tradition names legendary and semi-legendary figures as the creators of the system: the culture-hero Fuxi is said to have devised the eight trigrams, and King Wen and the Duke of Zhou are traditionally credited with the texts. Modern scholarship treats these attributions as tradition rather than established fact, and the text most likely grew over time rather than coming from one author.

The Zhouyi itself is a compact thing. For each of the sixty-four hexagrams it gives:

- **A name.** Often a single word or phrase, such as Waiting, The Well or Retreat.
- **A judgement.** A short text about the hexagram as a whole. It often contains stock phrases of the ancient oracle, such as "supreme success" or "it furthers one to cross the great water", along with notes on what is favourable or unfavourable.
- **Six line texts.** One for each line of the hexagram, counted from the bottom. Hexagrams 1 and 2 have an extra seventh passage for the situation in which every line changes. That makes 386 statements in all.

The language is terse, archaic and image-rich: a dragon in a field, a fox wetting its tail, a wild goose moving from shore to rock to treetop, a bird's nest burning. Scholars still argue about what some of the original phrases meant. This is not a defect in the book. It is part of why it can accompany so many different readers.

Divination was already an old practice when the Zhouyi took shape. Earlier, during the Shang period, diviners worked by heating bone and shell and reading the cracks. The Zhouyi belongs to a different technique, built on stalks and numbers, and its basic move is the same one you will learn in this course: produce a figure by a process that is not under your conscious control, then read the text attached to it.

## The Ten Wings

Over the following centuries, a body of commentary grew around the old text. Seven texts, several split into two parts, make up the traditional **Ten Wings** (the "wings" being thought of as aids that let the old text fly). In rough terms:

1. **The Tuan, the commentary on the judgements** (two parts). It explains each hexagram's name and judgement, and often reads the structure of the figure: which line holds the centre, which trigram is moving up or down.
2. **The Xiang, the commentaries on the images** (two parts). These give, for each hexagram, an image drawn from its two trigrams and a line of advice for the thoughtful person, and then a comment on each line.
3. **The Xici, the Appended Statements** (two parts). This is the philosophical heart: reflections on change, on the making of the trigrams, on divination procedure, and on what it means to live in harmony with the Way of heaven and earth.
4. **The Wenyan, the Words on the Text**, which comments at length on the first two hexagrams.
5. **The Shuogua, the Discussion of the Trigrams**, which assigns images, family roles, directions and attributes to the eight trigrams. You will meet this one in Lesson 3.
6. **The Xugua, the Sequence of the Hexagrams**, which tries to explain why each hexagram follows the one before.
7. **The Zagua, the Miscellaneous Notes**, which contrasts hexagrams in short pairs.

Tradition attributes the Ten Wings to Confucius. Modern scholarship does not accept that attribution: the commentaries appear to be the work of several hands, written over some time, probably in the later Warring States period and after. The attribution still tells you something real, though. For many centuries the book was read through a Confucian lens, as a text about the cultivation of character and wise conduct in public life.

## A classic among classics

During the Han dynasty the Yijing was classified as one of the **Five Classics**, the core canon of Chinese learning, alongside texts of poetry, history, ritual and the spring and autumn annals. This turned the book from a diviner's tool into a pillar of education, and a long line of commentators followed. Different eras read it differently. Some, such as the third-century scholar Wang Bi, read it with a strong Daoist influence and downplayed numerology. Song-dynasty thinkers such as Cheng Yi and Zhu Xi worked it into a moral and cosmological system and also wrote about how to use it for divination. We will touch on this in the next lesson.

## The order that was not always the order

The sequence of the hexagrams you will learn in this course, beginning with The Creative and The Receptive and ending with Before Completion, is called the **King Wen sequence** (named after that traditional figure, though the attribution is traditional). It is the received order, the one found in nearly all printed editions.

In 1973, archaeologists opened a tomb at Mawangdui, near Changsha in Hunan, which had been sealed in the second century BCE. Among the silk manuscripts they found was a version of the Yijing with a quite different arrangement of the hexagrams, along with some variant wording and some commentary material that was new to modern readers. This discovery showed that the received order was not the only one in circulation in early China, and that the text had a more fluid early history than the later tradition implied. It does not invalidate the King Wen sequence; it simply reminds us that the book we hold is the product of a long process of editing and choosing.

## How the West met the book

European scholars were aware of the Yijing from the seventeenth and eighteenth centuries, and the missionary and scholarly exchange of that era is a fascinating story in its own right. For English readers, the two most influential translations are:

- **James Legge's translation of 1882**, a scholarly, rather literal rendering that is now in the public domain.
- **Richard Wilhelm's German translation**, made with the help of Chinese teachers and published in the 1920s, which reached English readers in **Cary F. Baynes's translation in 1950**. The psychologist Carl Jung wrote a foreword for this edition, in which he linked the book's way of working with his idea of **synchronicity**, the notion of meaningful coincidence. This was Jung's personal interpretation, and it is not a scientific finding. It has nonetheless shaped the way many Western readers think about the book.

Neither translation is the book. Each is a translator's reading, and you will see in Lesson 14 how to work with several of them at once. Because modern translations are under copyright, this course never reproduces them. All the wording here is original to this course.

## What you will do in this course

By the end you will be able to:

- Explain the structure of the text and where each part comes from.
- Read lines, trigrams and hexagrams, and build any hexagram from scratch.
- Cast a reading by the three-coin method, understand the yarrow method, and read changing lines and the relating hexagram.
- Work with all sixty-four hexagrams in depth.
- Use more advanced tools such as nuclear hexagrams, as optional extras.
- Ask good questions, keep a useful journal, and read responsibly for yourself and others.

## Practice

1. **Map the structure.** Take a library or personal copy of any translation, or the I Ching entries in the Grimoire. Open it to Hexagram 1 and mark where you find the name, the judgement, the image and the line texts. Notice what the translator has added (introductions, commentary, notes) and what belongs to the old layers.
2. **Do a first compare.** Read the judgement of Hexagram 2, The Receptive, in two different versions if you can. List three differences in wording or tone. Do not judge which is correct. Just notice.
3. **Write your three views.** On a page, write one sentence under each heading: *What I know* about the I Ching, *what I have heard* tradition says, and *what I currently suspect or hope* about how it works. Re-read this at the end of the course.

## Reflection

- Which of the two lives of the book, the oracle or the philosophy, draws you most right now, and what does that tell you about why you are here?
- What would it mean for you to use a three-thousand-year-old text without believing it has special powers? What might you gain and what might you miss?
- Write three sentences describing how you will keep history, tradition and personal belief separate in your own practice.
`,
  },
  {
    title: "Yin, Yang and the Philosophy of Change",
    slug: "yin-yang-and-the-philosophy-of-change",
    description:
      "Change as the central idea, how yin and yang really work, and the Confucian, Daoist and other threads behind the book, along with how to approach it respectfully.",
    duration_minutes: 30,
    content: `## The idea at the centre

The word *yi* in the book's title is usually translated as "change", and change is the single most important idea in the whole system. Every hexagram is a snapshot of a situation in motion. Every changing line is a place where the snapshot is about to blur into the next one. If you take only one thing from this course, take this: **the I Ching does not describe fixed things. It describes processes, at particular stages, with particular directions.**

A later tradition says the word carries more than one sense at once: change, but also ease or simplicity (the sense that the underlying pattern of change is not complicated), and constancy (the sense that the law of change itself does not change). Scholars debate the origin of the character and these traditional glosses, so treat them as ways of thinking rather than as settled etymology. They are useful all the same. They suggest that the book wants you to see two things together: that everything is moving, and that the movement has a recognisable shape.

## Yin and yang

The pair of terms *yin* and *yang* is often explained as originally naming the shaded and sunlit sides of a hill. Over time they grew into a general vocabulary for any pair of complementary qualities. You will meet them as the two kinds of line: the solid line is yang, the broken line is yin.

A few principles make the pair much more useful than a simple good-and-bad scheme.

1. **They are relative, not absolute.** Something is yang compared with something else. A hillside is yin to the noon sun and yang to the valley's shade. In practice you will often ask, "Compared with what?"
2. **They are complementary, not opposed.** Neither can exist without the other. Night gives meaning to day, rest gives meaning to work. Thinking of them as dancers rather than enemies is closer to the spirit of the book.
3. **Each contains the seed of the other.** The traditional images show the sun at its height already beginning to decline, and the deepest winter holding the first stirring of spring. In the lines of the book this appears as the idea that a line at its extreme turns into its opposite.
4. **Neither is better.** Yang is not good and yin is not bad. Yang is the active, the firm, the creative, the bright, the expanding. Yin is the receptive, the yielding, the supportive, the dark, the contracting. A situation in which everything is yang is as unbalanced as one in which everything is yin. Many hexagrams warn against too much of either.

A word of care: in some older texts, and in many popular books, yang is paired with male and yin with female, and the pairing is sometimes used to justify stereotypes. The Appended Statements do use family and gender imagery, as you will see in the trigram lesson. For practical reading, though, it is wise to treat yin and yang as *qualities that any person or situation can show*, not as descriptions of men and women. A woman leading a campaign is acting in a yang way; a man listening quietly is acting in a yin way; most of us shift many times a day.

## How the system thinks

Western habits of thought lean toward cause and effect: A leads to B, which leads to C. The I Ching leans toward another style that scholars often call **correlative thinking**. It looks at how things *fit together* in a moment: this arrangement of forces resembles that image from nature, and the wise response in the image gives a hint about the wise response in life. Some features of this way of thinking are worth learning explicitly.

- **Situations, not verdicts.** A hexagram names a type of situation (Waiting, Conflict, Retreat, Abundance) and the stance appropriate to it. It does not announce an outcome.
- **Timing is central.** The Chinese idea of *shi*, the right moment, runs through the book. The same action that is wise at one stage is foolish at another. Retreat can be a triumph in one hexagram and a failure of nerve in another.
- **Position matters.** Each of the six places in a hexagram has its own character, like roles in an organisation. You will study these in Lesson 4.
- **Everything is part of a larger pattern.** Heaven, earth and humanity are a trio. The six lines of a hexagram are traditionally understood as two for heaven (the upper two), two for humanity (the middle two) and two for earth (the lower two). A person's choices sit between the larger forces above and the ground below.
- **Images are tools.** Wind, water, mountain, fire are not decorations. They are how the book thinks.

## The cycle, not the line

Think of the year. Midwinter is the point of deepest yin, and yet it is exactly then that the days begin to lengthen. Midsummer is the height of yang, and then the days shorten. The I Ching treats most human situations the same way. Success contains the conditions for decline (that is why Abundance carries a warning about the afternoon sun), and hardship contains the seeds of recovery (that is why Return follows Splitting Apart). A wise reader does not panic at the bottom of a cycle or relax at the top. They ask: *Where in the cycle are we? What does this stage call for?*

This is not a doctrine of fatalism. The book consistently stresses that your conduct matters. It treats you as a participant in the process, one whose choices shift how a situation develops. The Image texts, as you will see, almost always say what "the superior person" does in response to a situation: the book is a guide to action, not a catalogue of fates.

## Confucian, Daoist and other threads

Part of the reason the Yijing survived for so long is that it could be read in many ways.

- **The Confucian thread.** The Ten Wings, as they came to be read, emphasise the cultivation of character and the responsibilities of those in public roles. The "superior person" (a common translation of *junzi*, which could also be rendered "exemplary person") is a recurring figure who responds to each situation with fitting conduct: restraint in Conflict, generosity in Great Possession, sincerity in Inner Truth. The book became part of the education of officials.
- **The Daoist thread.** Daoist writers such as those behind the *Laozi* and the *Zhuangzi* share the book's interest in change, in yielding, in the way of water, and in acting without forcing. Some commentators read the Yijing through this lens, and the hexagram The Receptive and many others have a Daoist flavour. It is more accurate to say that the book and the Daoist texts belong to a shared intellectual world than to say the Yijing is a Daoist book.
- **Other threads.** Over the centuries the system was also used in cosmology, the calendar, medicine, military strategy, and various schools of numerology and geomancy. You may meet claims that the I Ching "explains" these fields. Treat those with the same measured interest you bring to everything else: ask what a tradition claims, who held it, and what evidence supports it.

## Approaching the book respectfully

You are studying a living tradition of another culture. Some simple habits keep you honest.

- Learn the names. The Chinese names (Qián, Kūn, Zhūn and so on) are given in this course alongside the English ones. You do not need to speak Chinese, but seeing the originals reminds you that "The Creative" is a translator's choice among several.
- Avoid the phrase "ancient Chinese secret". The book is not a secret, and it is not a single voice. It is a collection of layers with a documented, sometimes contested history.
- Be wary of generalisations about "the Chinese view" of anything. China is vast, and views of the Yijing varied across time and school.
- Prefer translators who are scholars, and read their introductions. We will return to this in Lesson 14.
- Remember that people today in Chinese-speaking communities still use the book in a variety of ways. You are a guest in a long conversation.

## Practice

1. **Yin and yang in a day.** For one day, write down five moments and label each as more yin or more yang *relative to* the moment before it (for example: "a meeting (yang) after a long quiet breakfast (yin)"). Then find one moment that contained both.
2. **The turning point.** Write about a time when something you thought was permanent changed. Mark where the turn really began. Was it visible at the time?
3. **Position in the cycle.** Choose a current project or situation. Place it on a circle of the year. Is it spring (just beginning), summer (at full strength), autumn (beginning to fade), or winter (fallow)? What does that stage ask of you?

## Reflection

- Where in your own life are you treating something as fixed when it is actually in motion?
- Which are you more comfortable with, yin or yang, and where does the other quality feel unfamiliar or unwelcome?
- What would it mean to respond to a difficult situation not with "What will happen?" but with "What stage of the process is this, and what does it call for?"
`,
  },
  {
    title: "The Eight Trigrams in Depth",
    slug: "the-eight-trigrams",
    description:
      "Images, family roles, qualities and associations for each trigram, with the Early Heaven and Later Heaven arrangements clearly distinguished.",
    duration_minutes: 35,
    content: `## Eight pictures of change

Every hexagram is built from two trigrams, so the eight trigrams are the alphabet of the whole system. If you know them well, you can often get a good first reading of a hexagram before you open a book: you see two images, one below and one above, and the relationship between them tells a story.

A trigram is three lines. Because each line can be yang (solid) or yin (broken), there are 2 × 2 × 2 = 8 possibilities. Tradition gives each one an image from nature, a family role, a characteristic quality, and associations with parts of the body, animals, directions and seasons. Most of these associations come from the Discussion of the Trigrams (the *Shuogua*, one of the Ten Wings), which lists them at length. Some are intuitive and some are puzzling. Learn the image and the quality first. The rest is useful colour and, for the curious, a window into how early Chinese writers thought.

In this lesson lines are written **from the bottom up**, with ⚊ for a solid yang line and ⚋ for a broken yin line.

## The eight, one by one

### Heaven (Qián)

Lines, bottom to top: ⚊ ⚊ ⚊. Three solid lines: pure yang. The image is the sky, the heavens, and the quality is **strong, creative, initiating**. In the family it is the **father**. The body part associated with it is the head, and the animal is the horse. Heaven is about drive, vision and the power to begin. Its shadow is rigidity and pride, the strength that cannot bend.

### Earth (Kūn)

Lines: ⚋ ⚋ ⚋. Pure yin. The image is the ground, and the quality is **receptive, yielding, supporting**. It is the **mother**; the body part is the belly, the animal the ox or cow. Earth carries, nourishes and allows things to grow. Its shadow is passivity, the receptivity that never says no.

### Thunder (Zhèn)

Lines: ⚊ ⚋ ⚋. One yang line at the bottom pushes up under two yin lines. The image is thunder and the quality is **arousing, moving, shocking into motion**. It is the **eldest son**; the body part is the foot, the animal the dragon. Thunder is energy that breaks through, the start of spring. Its shadow is impulsiveness and alarm.

### Water (Kǎn)

Lines: ⚋ ⚊ ⚋. A yang line sunk between two yin lines. The image is water, rain, rivers and clouds, and the quality is **danger, depth, flowing through difficulty**. It is the **middle son**; the body part is the ear, the animal the pig. A yang line enclosed by yin looks like a solid core within a pit, and this trigram is associated with hard places and also with honesty (it keeps its nature while it flows through). Its shadow is anxiety and entrapment.

### Mountain (Gèn)

Lines: ⚋ ⚋ ⚊. A yang line on top of two yin. The image is the mountain and the quality is **stillness, stopping, keeping a boundary**. It is the **youngest son**; the body part is the hand, the animal the dog. Mountain is the power to halt, to meditate, to hold a position. Its shadow is stubbornness and withdrawal.

### Wind (Xùn)

Lines: ⚋ ⚊ ⚊. One yin line at the bottom beneath two yang lines. The image is wind and also wood, the growth of trees, and the quality is **gentle, penetrating, persistent**. It is the **eldest daughter**; the body part is the thigh, the animal the fowl (often rendered rooster or chicken). Wind works by repetition, slipping into every crack. Its shadow is indecision and being swayed by every breeze.

### Fire (Lí)

Lines: ⚊ ⚋ ⚊. A yin line in the middle between two yang lines. The image is fire, the sun, lightning, and the quality is **clinging, bright, illuminating**. It is the **middle daughter**; the body part is the eye, the animal the pheasant. Fire gives light by attaching itself to something that burns, which is why the quality is "clinging". Its shadow is dependence and burning out.

### Lake (Duì)

Lines: ⚊ ⚊ ⚋. A yin line on top of two yang lines. The image is a lake or marsh, and the quality is **joyous, open, delighting**. It is the **youngest daughter**; the body part is the mouth, the animal the sheep or goat. Lake is pleasure, conversation and exchange. Its shadow is flattery and empty talk.

## Family and structure

The Discussion of the Trigrams organises the last six trigrams into a family. Heaven and Earth are parents, and their six children are produced by the single line that distinguishes each. A trigram with a single yang line among yin lines is a **son**: Thunder (yang at the bottom, the eldest), Water (yang in the middle, the middle son), Mountain (yang at the top, the youngest). A trigram with a single yin line among yang lines is a **daughter**: Wind (yin at the bottom, the eldest), Fire (yin in the middle), Lake (yin at the top, the youngest).

This family language is traditional and symbolic. It gives you handy mnemonics and a way of thinking about the relationships *within* a hexagram: a hexagram with Mountain above and Water below, for instance, pairs youngest son with middle son, which a traditional reader will notice. You do not have to use the family framework, but it often illuminates the Image and Judgement of a hexagram.

## Two arrangements: Early Heaven and Later Heaven

The eight trigrams are traditionally laid around a circle in two famous arrangements, and it matters to say which one a statement relies on.

**The Early Heaven (or Primal) arrangement**, traditionally attributed to Fuxi and best known through the Song-dynasty scholar Shao Yong, places opposites across from one another. Heaven sits at the south (at the top of the traditional diagram) and Earth at the north; Fire is east and Water is west; Thunder is northeast and Wind southwest; Lake is southeast and Mountain northwest. Each trigram faces its exact line-for-line opposite. This arrangement is about structure and balance and is often used in philosophical discussions.

**The Later Heaven (or Inner World) arrangement**, traditionally attributed to King Wen and described in the Discussion of the Trigrams, runs through the year and the day:

- **Thunder** in the east: spring, the sunrise, new beginnings.
- **Wind** in the southeast: late spring, early summer, growth.
- **Fire** in the south: summer, the height of the sun.
- **Earth** in the southwest: late summer, the time of harvest and nourishment.
- **Lake** in the west: autumn, the evening, harvest joy.
- **Heaven** in the northwest: early winter, the time of the great opposition of yin and yang.
- **Water** in the north: winter, the dark, the deep.
- **Mountain** in the northeast: the end of winter and the start of the new year, where one cycle closes and another begins.

When this course mentions a direction or season for a trigram, it is the Later Heaven arrangement unless we say otherwise. The attributions of both diagrams to Fuxi and King Wen are traditional. The forms in which we have the diagrams are generally associated with later periods, and scholars debate the details.

## Using the trigrams in a reading

Here are three habits that will make hexagram reading faster.

1. **See two scenes.** Before looking anything up, name the two images and their positions. Fire over Water (After Completion): something hot above something cold and wet, the kettle on the stove. Water over Fire (Before Completion): the water above the fire, so that it will douse it. The picture already tells you something about the relation of the two forces.
2. **Notice direction.** Heaven and Fire tend to move up, Earth and Water tend to move down, Thunder and Wind move, Mountain stops, Lake opens. When the upper trigram moves up and the lower moves down, the forces are drifting apart; when the upper descends and the lower rises, they meet. You will see this at work in Peace and Standstill.
3. **Ask what each trigram contributes.** Is the lower trigram the ground I stand on, and the upper the situation above me? Is one the inner state and the other the outer circumstance? This is the subject of Lesson 4.

## Practice

1. **Learn by drawing.** On an index card for each trigram, draw the three lines, write the name and the single-word quality. Shuffle them and drill until you can name each one from the lines in a few seconds.
2. **Find them in the world.** For one day, label what you notice with a trigram: the sound of a lorry as Thunder, a long meeting that settles into a stalemate as Mountain, a friendly chat as Lake. Note which ones you saw most often.
3. **Choose your trigram of the day.** In the morning, choose the quality you most need (not the one you most like). At night, write whether you met it and what the shadow side looked like.
4. **Describe five hexagrams from their images alone.** Take Hexagrams 11, 12, 29, 52 and 58 (you can look at the data in the Grimoire) and, without reading the text, write a sentence for each saying what it feels like.

## Reflection

- Which trigram do you most identify with in your current season of life, and which one are you avoiding?
- Which trigram is hardest for you to respect: the receptive Earth, the dangerous Water, the immovable Mountain, or another? Why?
- Think of a person you know well. Which trigram would you say they most embody, and which do they most lack?
`,
  },
  {
    title: "Six Lines: Positions, Relationships and Building a Hexagram",
    slug: "lines-positions-and-building-hexagrams",
    description:
      "The six places, lines in and out of place, correspondence and ruling lines, and how to read the dialogue between the lower and upper trigram, with a complete lookup.",
    duration_minutes: 35,
    content: `## From alphabet to sentences

If the eight trigrams are the alphabet, the hexagram is the word, and the six lines inside it are its letters. This lesson teaches you to build any hexagram from scratch, to find it in a reference, and to read its internal structure: the six places, the relationships between lines, and the dialogue between the lower and upper trigram. These are the tools that let you see a hexagram as a *situation* instead of as a label.

## The six places

Lines are always counted **from the bottom up**. The first line is at the bottom and the sixth at the top. The structure is like a building, a plant, or a story: the bottom is the foundation or beginning, and the top is the end or the outermost layer.

Each place has a traditional character, drawn from the Ten Wings and the commentary tradition. Think of these as roles that a line plays, whatever hexagram it appears in.

1. **Line 1: the beginning.** The ground level, the first stirring, the seed. Often hidden or small, with little power yet. Advice here tends to be about *not rushing*, or about the importance of getting the start right.
2. **Line 2: the inner centre of the lower trigram.** A place of influence and service. Traditionally the place of the capable official or minister, working close to the ground with real competence. A line here is often well supported.
3. **Line 3: the top of the lower trigram.** A threshold, a place of transition and restlessness. You are at the edge of the lower world, wanting to cross into the upper. The text for this line is often cautionary: it is a place of strain, overreach or danger.
4. **Line 4: the entrance to the upper trigram.** You have crossed, and you stand close to the seat of power. This is a place of caution, of closeness to authority, of how one behaves near those with greater power. Often about alliance, support or fear.
5. **Line 5: the ruler's place.** The centre of the upper trigram and the position of greatest influence and visibility. A line here is in the leader's seat and carries responsibility.
6. **Line 6: the end.** The top, where the process has gone as far as it can. This can be the sage who has withdrawn from affairs, or the excess of a process that has gone too far, and it often points to a transition into the next hexagram.

In the first hexagram, The Creative, the six lines are told as the stages of a dragon: hidden, appearing in the field, restless at the threshold, testing the depths, flying, and finally overreaching. Many readers find it helpful to hold that dragon in mind as a model for the six places.

The six places are also often grouped in pairs: lines 1 and 2 belong to the earth (the ground), lines 3 and 4 to humanity (the place of human choice, between the other two) and lines 5 and 6 to heaven. This is a loose guide, not a rule.

## Places that suit their lines

The places have a yin or yang character too. The odd places (1, 3, 5) are traditionally called yang places and the even places (2, 4, 6) yin places. A yang line in an odd place or a yin line in an even place is said to be in its **proper place** (sometimes called "correct"), and a line in the opposite kind of place is "out of place". There is a hexagram in which every line is in its proper place, After Completion (⚊ ⚋ ⚊ ⚋ ⚊ ⚋), and one in which every line is out of place, Before Completion (⚋ ⚊ ⚋ ⚊ ⚋ ⚊). The names tell you something important: the first is a settled order that is in danger of going stale, and the second is a muddle that is full of possibility.

Do not treat "proper" as "good". Traditional commentators made a great deal of it, but the texts themselves are often more subtle: a line out of place may be fortunate because it is flexible, and a line in its proper place may be stiff.

The two **central** places, lines 2 and 5, are given special honour. They are the centre of the lower and upper trigram respectively, and a line that "holds the centre" is traditionally regarded as balanced and moderate. A line that is both central and in its proper place (a yin line at 2 or a yang line at 5) is considered particularly well placed.

## Relationships between lines

Beyond its own place, each line has relationships with the others. Three are most often taught.

- **Correspondence.** Line 1 corresponds to line 4, line 2 to line 5, and line 3 to line 6. A pair resonates, in the traditional view, when one is yin and the other yang: they complement each other and can help each other. If both are yin or both yang, they merely sit side by side.
- **Neighbours.** A line interacts with the lines directly above and below it. Traditional commentary describes a yin line *resting on* a yang line below it as supported, and a yin line *riding* above a yang as in an uneasy relationship, since the soft appears to sit on the firm. Different commentators weigh this differently, so treat it as a lens rather than a law.
- **The lone line.** Where a hexagram has five lines of one kind and a single line of the other, tradition often calls the odd one out the **ruler** of the hexagram. In Great Possession, a single yin line at the fifth place (the ruler's seat) sits among five yang lines: the soft centre that the strong all gather around. In The Army, a single yang line at the second place commands the yin lines around it, like a general with a troop. In Modesty, one yang line at the third place is surrounded by yin, the strength quietly held. Reading for the lone line gives you the hexagram's central character very quickly.

All of this is optional. You can read the I Ching well without it, using the names, images and judgements. But on the day you notice that line 5 of your hexagram is in the ruler's seat and is changing, you will feel why the structure matters.

## Lower and upper: the two trigrams

Lines 1 to 3 form the **lower trigram** (sometimes called the inner), and lines 4 to 6 the **upper trigram** (the outer). The relationship between them is the first thing to read in a hexagram. There is no single rule for what they represent, but these frames are common and useful.

- **Inner and outer.** The lower is what is going on inside you or the situation: your resources, mood or foundation. The upper is what is in front of you or around you: the circumstance, the challenge or the context.
- **Below and above.** The lower is the ground, the base, the followers, the beginning. The upper is the leadership, the outcome, the sky.
- **Present and approaching.** In a reading about a process, the lower may show where you are and the upper what is coming.

In every frame, look at the **direction of movement**. If Heaven is above and Earth below (Standstill), the lighter element rises and the heavier sinks, and they move apart. If Earth is above and Heaven below (Peace), the heavy element above descends toward the light one rising from below, and they meet and mingle. The same two trigrams in the opposite arrangement tell opposite stories.

Eight hexagrams are made of a trigram doubled upon itself: The Creative, The Receptive, The Arousing (Thunder), Keeping Still (Mountain), The Abysmal (Water), The Clinging (Fire), The Gentle (Wind) and The Joyous (Lake). These are sometimes called the pure or doubled hexagrams. They intensify the quality of their trigram, for better or worse: danger doubled, brightness doubled, gentleness doubled.

## Finding a hexagram

To find a hexagram from six lines, split the lines into the lower three and the upper three. Work out which trigram each is (Lesson 3), then find the pair in this list, which gives the hexagram numbers as in the King Wen sequence. The list is organised by the **upper** trigram.

- **Heaven above:** Heaven below, 1 The Creative; Earth below, 12 Standstill; Thunder below, 25 Innocence; Water below, 6 Conflict; Mountain below, 33 Retreat; Wind below, 44 Coming to Meet; Fire below, 13 Fellowship; Lake below, 10 Treading
- **Earth above:** Heaven below, 11 Peace; Earth below, 2 The Receptive; Thunder below, 24 Return; Water below, 7 The Army; Mountain below, 15 Modesty; Wind below, 46 Pushing Upward; Fire below, 36 Darkening of the Light; Lake below, 19 Approach
- **Thunder above:** Heaven below, 34 The Power of the Great; Earth below, 16 Enthusiasm; Thunder below, 51 The Arousing (Thunder); Water below, 40 Deliverance; Mountain below, 62 Preponderance of the Small; Wind below, 32 Duration; Fire below, 55 Abundance; Lake below, 54 The Marrying Maiden
- **Water above:** Heaven below, 5 Waiting; Earth below, 8 Holding Together; Thunder below, 3 Difficulty at the Beginning; Water below, 29 The Abysmal (Water); Mountain below, 39 Obstruction; Wind below, 48 The Well; Fire below, 63 After Completion; Lake below, 60 Limitation
- **Mountain above:** Heaven below, 26 The Taming Power of the Great; Earth below, 23 Splitting Apart; Thunder below, 27 Nourishment; Water below, 4 Youthful Folly; Mountain below, 52 Keeping Still (Mountain); Wind below, 18 Work on What Has Been Spoiled; Fire below, 22 Grace; Lake below, 41 Decrease
- **Wind above:** Heaven below, 9 The Taming Power of the Small; Earth below, 20 Contemplation; Thunder below, 42 Increase; Water below, 59 Dispersion; Mountain below, 53 Development; Wind below, 57 The Gentle (Wind); Fire below, 37 The Family; Lake below, 61 Inner Truth
- **Fire above:** Heaven below, 14 Great Possession; Earth below, 35 Progress; Thunder below, 21 Biting Through; Water below, 64 Before Completion; Mountain below, 56 The Wanderer; Wind below, 50 The Cauldron; Fire below, 30 The Clinging (Fire); Lake below, 38 Opposition
- **Lake above:** Heaven below, 43 Breakthrough; Earth below, 45 Gathering Together; Thunder below, 17 Following; Water below, 47 Oppression; Mountain below, 31 Influence; Wind below, 28 Preponderance of the Great; Fire below, 49 Revolution; Lake below, 58 The Joyous (Lake)

For example, if the lower three lines (bottom to top) are ⚊ ⚋ ⚋ (Thunder) and the upper three are ⚊ ⚊ ⚊ (Heaven), look under Upper Heaven for lower Thunder and you will find 25, Innocence.

## A method for reading structure

When you have a hexagram in front of you, try this order before reading any text. It takes about two minutes.

1. Name the two trigrams and their images, upper and lower.
2. State the relationship in plain language: "Water over Mountain: water gathered in front of a barrier."
3. Notice the direction of movement: do the two images meet, part, clash or support each other?
4. Look for the lone line, if there is one, and note its place.
5. Notice whether the centre lines, 2 and 5, are yin or yang.
6. Write one sentence: "This looks like a situation in which..."

Then read the name, the judgement and the image, and compare your sentence with what the text says. Where you were close, trust your growing intuition. Where you were wrong, learn why.

## Practice

### Drill set

Identify the lower trigram, the upper trigram and the hexagram for each of these sets of lines (bottom to top). The answers follow the list so you can check yourself.

- ⚋ ⚋ ⚋ ⚊ ⚊ ⚊
- ⚊ ⚋ ⚊ ⚋ ⚊ ⚋
- ⚋ ⚊ ⚋ ⚋ ⚋ ⚊
- ⚊ ⚊ ⚋ ⚋ ⚊ ⚋
- ⚋ ⚋ ⚊ ⚋ ⚋ ⚋
- ⚊ ⚋ ⚋ ⚊ ⚋ ⚋

The answers, in order: 12 Standstill (Earth below, Heaven above); 63 After Completion (Fire below, Water above); 4 Youthful Folly (Water below, Mountain above); 60 Limitation (Lake below, Water above); 15 Modesty (Mountain below, Earth above); 51 The Arousing (Thunder doubled).

### Exercises

1. **Write the lines.** Pick five hexagrams from the Grimoire library and draw their six lines from the data, bottom to top, then find the lone line if there is one.
2. **Structure first.** Cast a hexagram (or choose one at random) and complete the six-step structural method above *before* reading the text. Then read the text and write down what you got right and wrong.
3. **Two directions.** Compare Peace and Standstill. Describe in a paragraph how the same two images, Heaven and Earth, produce opposite situations.

## Reflection

- Think of a situation in your life right now. Which of the six places would you say you occupy: the beginning, the helper, the threshold, the one near power, the ruler, or the end?
- Is the "lower trigram" of your situation (your inner state) matched or mismatched with the "upper" (your circumstances)?
- Which kind of structural reading came naturally to you, and which felt forced?
`,
  },
  {
    title: "Asking Good Questions and Preparing to Cast",
    slug: "asking-good-questions",
    description:
      "How to craft open, self-directed questions, avoid the yes-or-no trap, prepare your space and state of mind, and decide how often to ask.",
    duration_minutes: 30,
    content: `## The quality of the answer begins with the question

Before you learn to cast a hexagram, learn to ask. Most disappointing readings, and a good many misleading ones, trace back to a badly made question. The I Ching is a book of images about situations and conduct. It is not a database of facts, a yes-or-no machine or a way to see through walls. When you ask it something in the form it is built for, it can give you a surprising amount to think about. When you ask it for a verdict, it gives you something that sounds like a riddle.

There is a nice piece of old wisdom here. The judgement of Hexagram 4, Youthful Folly, is traditionally read as a rule about consultation: the student seeks the teacher, not the teacher the student; the first sincere question receives an answer; and asking the same thing again and again out of dissatisfaction is a kind of disrespect, which brings no further instruction. Whether you take this as a statement about a teacher or about the book itself, the practical lesson is excellent. **Ask once, sincerely, and then live with the answer before you ask again.**

## What the book is good at

The I Ching is strongest when your question concerns one of these.

- **The nature of a situation.** "What is going on in this conflict that I may not be seeing?"
- **The right approach.** "How might I approach the conversation with my manager?"
- **The quality needed.** "What quality do I need to bring to the coming year?"
- **The stage of a process.** "Where is this project in its cycle, and what does that stage ask?"
- **Your own role.** "What is my part in this pattern?"

Notice that every one of these is open and every one is about *you*, your understanding and your conduct. They treat the book as a thoughtful companion, not as a seer.

## The yes-or-no trap

Compare these pairs.

- *Will she come back to me?* becomes *What should I understand about where this relationship stands, and what is mine to do?*
- *Should I take the job in Leeds?* becomes *What would it mean for me to take this job, and what am I really weighing?*
- *Will the surgery go well?* becomes *How might I prepare myself, emotionally and practically, for what is coming?* (and the medical question itself belongs with your doctors)
- *Is my business partner lying?* becomes *What is my own part in this tension, and what would a clear, honest conversation need from me?*

Yes-or-no questions go wrong for three reasons. First, the book does not give yes-or-no answers, so you end up interpreting the reply to fit your hopes, which is a form of self-deception. Second, they put the outcome in the driving seat and leave you as a spectator. Third, they often rest on an unspoken assumption (that the relationship should continue, that the job is the only choice) that never gets examined.

Questions about **other people's thoughts, feelings or secret actions** deserve special mention. You will often feel a strong pull to ask them. Resist it. Besides being unreliable, this kind of question tends to turn a reading into a form of surveillance, and it keeps your attention on someone you cannot control. Turn it round to your own position: what you want, what you are afraid of, what you can do.

## Choosing between options

Divination is often consulted at a fork. A traditional mistake is to cast one hexagram for "A" and one for "B" and pick the one that "looks better", which is just a coin flip with extra steps. Better approaches:

- Ask one open question about the decision as a whole: *What do I need to understand about this choice?*
- Or ask about each path in the same neutral form, such as *What would it be like to walk this path, and what would it ask of me?*, then compare the two answers as pictures of two different lives, not as scores.
- Or set the decision aside and ask about the quality you will need either way.

In every case, you remain the one who chooses.

## A checklist for a good question

Before casting, test your question against these five points.

1. **Open.** Does it start with *what*, *how* or *where* rather than *will*, *should* or *is*?
2. **Mine.** Is it about my understanding, choices and conduct?
3. **Single.** Does it ask one thing? Two questions in one sentence muddle the result.
4. **Bounded.** Is it specific enough to hold in the mind? "What do I need to know about this month's move?" works better than "What about everything?"
5. **Honest.** Am I really asking, or am I fishing for permission? If I already know what I want to hear, can I admit it and ask anyway?

If it fails one of these, rewrite it. The rewriting is often where the insight happens.

## Preparing yourself

You do not need ceremony. Some people like a little, and there is nothing wrong with that, provided you know why you are doing it.

- **A quiet interval.** Five minutes of stillness before the first throw does more than any candle. Put the phone in another room.
- **A written question.** Write the question at the top of a page, with the date, before you throw. This stops you from rewording the question after you have seen the answer.
- **A note about your own state.** Add a line about your mood, what you hope will come up, and what you fear. Re-reading this later shows you how your hopes bend your interpretation, which is a very useful thing to learn.
- **Respectful handling.** Many practitioners keep their coins or stalks in a special bag or cloth, bow slightly or wash their hands first. The Contemplation hexagram, in its judgement, speaks of cleansing the hands before an offering, which has often been read as the importance of sincerity at the start of a rite. You can take such gestures as ways of marking the time as different. They do not make the book work any better. Sincerity does that for you.
- **Time.** Give yourself enough that you can read, not just cast. A fifteen-minute reading is more useful than a three-minute one.

## How often to ask

A practical rule, which also matches the old advice about not pestering the oracle: **one reading per question, and wait before returning to it.** If circumstances change substantially, or at least some days have passed and you have acted on what you learned, ask again, and say in your journal what has changed. If you notice yourself casting repeatedly until a better hexagram appears, you are no longer consulting. You are shopping, and the practice has lost its integrity. In that case, put the coins away, go for a walk, and perhaps write about why you are afraid of the first answer.

## Practice

1. **Rewrite five.** Take these closed questions and rewrite each as an open, self-directed one: "Will I get the promotion?", "Should I forgive him?", "Is this the right house?", "Does my friend secretly resent me?", "Will I be happy if I move abroad?"
2. **Your own list.** Write three real questions you would like to put to the book in the coming weeks. Run each through the five-point checklist and write the final version of each.
3. **The stillness test.** Sit for five minutes before writing a question, with no phone and no goal. Notice what question actually comes up. Is it the one you thought you had?
4. **Question bank.** Start a page in your journal called *Questions worth asking*, and add to it whenever one occurs to you. This is the beginning of a practice that will outlast this course.

## Reflection

- What do you most want an oracle to tell you, and what does that say about what you are afraid of?
- When you ask a closed question, whose hand is on the steering wheel? What would it take to put your own hand back on?
- Describe a time you got what you asked for and found it was not what you needed.
`,
  },
  {
    title: "The Three-Coin Method in Full",
    slug: "the-three-coin-method",
    description:
      "Values, odds, step-by-step procedure and three worked examples, from a hexagram with no changing lines to one with two, building both primary and relating hexagrams.",
    duration_minutes: 35,
    content: `## The method most people use

The three-coin method is a simplified form of the older yarrow-stalk procedure, which we will meet in the next lesson. It is quick, needs only three coins and a page of paper, and is what the great majority of modern readers use. Learn it thoroughly and you will have a reliable way to generate a hexagram with changing lines for the rest of your practice.

A caution before we start. The method is a **randomising procedure**. It produces a hexagram by a process you cannot predict. What happens next is up to you: you attach a question to it, read a text, and use your judgement. Whether you think the result is chance, synchronicity or guidance, the interpretation is where the real work lies.

## What you need

- **Three coins of the same kind.** Any three identical coins will do. If you like, you can use traditional Chinese cash coins, but ordinary coins are fine. They should be fairly flat so that they land cleanly.
- **A surface that stops them rolling away.** A cloth, a tray or a table with a soft mat.
- **Paper and pen.** You will record six lines, one at a time.
- **Your question,** written at the top of the page along with the date.

## The values

This course uses the same convention as the introductory course: **heads count as 3 and tails count as 2.** Some practitioners, especially those using Chinese cash coins, assign the values differently (for example, calling the inscribed side yin and giving it 2). Provided the *sums* come out the same, the method works the same. If you use another convention, decide on it in advance and stick to it.

For each throw, toss all three coins together and add up their values. There are only four possible totals.

- **9: three heads** (3 + 3 + 3). This is **old yang**: a solid line that is **changing**. Write it as ⚊ with a small circle, "o".
- **8: two heads and one tail** (3 + 3 + 2). This is **young yin**: a broken line that is **stable**. Write it as ⚋.
- **7: one head and two tails** (3 + 2 + 2). This is **young yang**: a solid line that is **stable**. Write it as ⚊.
- **6: three tails** (2 + 2 + 2). This is **old yin**: a broken line that is **changing**. Write it as ⚋ with a small cross, "x".

If you are ever unsure, do not trust memory for how many heads make a 7 or an 8. **Simply add the coin values**: 3 for each head and 2 for each tail. The sum tells you the line.

The words "old" and "young" are traditional. Young lines are stable and stay what they are. Old lines are extreme and are about to turn into their opposite. An old yang line (9) becomes yin. An old yin line (6) becomes yang. That turning is the heart of the system, and the next lessons will show you what to do with it.

## The odds

It helps to know the shape of the probabilities, because it tells you what is typical. With coins, each total has these chances.

- 6 (old yin): 1 in 8
- 7 (young yang): 3 in 8
- 8 (young yin): 3 in 8
- 9 (old yang): 1 in 8

Yin and yang lines are equally likely overall (half each), and any single line has a 1 in 4 chance of being a changing line. Across six throws, that gives the following chances for the number of changing lines in a whole hexagram, rounded to one decimal place:

- no changing lines: about 17.8 percent
- exactly one: about 35.6 percent
- exactly two: about 29.7 percent
- exactly three: about 13.2 percent
- four: about 3.3 percent
- five: about 0.4 percent
- all six: about 0.02 percent (roughly 1 in 4,096)

So most hexagrams, about 83 percent, will have at least one changing line, and one or two changing lines is the commonest case. A reading with five or six changing lines is rare, which makes it worth noticing.

## Step by step

1. **Settle and ask.** Pause, read your question aloud or silently, and hold it in mind.
2. **Throw the coins.** Shake them in cupped hands and let them fall. Read the three faces and add the values.
3. **Record the first line at the bottom of the page.** Write the total and the line.
4. **Repeat five more times,** recording each new line *above* the previous one. The page builds upwards, as the hexagram does.
5. **Check the six lines** and mark the changing ones (the 6s and 9s).
6. **Find the lower trigram** from lines 1 to 3, and the **upper trigram** from lines 4 to 6. Use the lookup from Lesson 4 to find the hexagram number. This is your **primary hexagram**.
7. **If there are changing lines, write a second hexagram** next to it by flipping each changing line to its opposite (6 becomes yang, 9 becomes yin) and leaving the stable lines alone. This is the **relating hexagram**. Lesson 8 shows how to read it.
8. **Read the text,** then write your impressions in your journal before closing the book.

A few practical tips. If a coin rolls off the surface or lands awkwardly, simply re-throw that line, not the whole hexagram. If you are interrupted halfway, it is better to start again after a pause than to resume. And do not worry about the "feel" of throwing: no particular motion is better than another.

## Worked example A: no changing lines

Question: *How might I approach the presentation I am about to give?*

Throws, from the first to the sixth: 7, 8, 7, 8, 8, 7.

- Line 1: 7, young yang, solid.
- Line 2: 8, young yin, broken.
- Line 3: 7, young yang, solid.
- Line 4: 8, young yin, broken.
- Line 5: 8, young yin, broken.
- Line 6: 7, young yang, solid.

The lower trigram (lines 1 to 3) is solid, broken, solid: **Fire**. The upper trigram (lines 4 to 6) is broken, broken, solid: **Mountain**. Mountain above Fire is **Hexagram 22, Grace**. There are no changing lines, so you read the hexagram as a whole and nothing more.

Grace is about the beauty of form that adorns something sound, and it warns against letting decoration replace substance. For someone preparing a presentation, a first reading might be: *Take care with how it looks and sounds, and make sure what you are presenting is itself solid.* Fire at the foot of a mountain lights its slopes, so the clarity and polish serve something steady underneath. You would then work with the judgement, the image and the advice, as the teaching on Hexagram 22 (in Lesson 11) will show.

## Worked example B: two changing lines

Same question, same hexagram, but suppose the throws were 9, 8, 7, 6, 8, 7.

- Line 1: 9, old yang, solid and **changing**.
- Line 2: 8, young yin, broken.
- Line 3: 7, young yang, solid.
- Line 4: 6, old yin, broken and **changing**.
- Line 5: 8, young yin, broken.
- Line 6: 7, young yang, solid.

The primary hexagram is still Fire below and Mountain above: Hexagram 22, Grace. But now lines 1 and 4 are changing. Flip them. Line 1 becomes broken and line 4 becomes solid. The new lower trigram, lines 1 to 3, is now broken, broken, solid, which is **Mountain**. The new upper trigram, lines 4 to 6, becomes solid, broken, solid, which is **Fire**. Fire above Mountain is **Hexagram 56, The Wanderer**.

So the story is: Grace is changing into The Wanderer. The situation is about polish and form (Grace), but lines 1 and 4 add particular emphasis, and the relating hexagram suggests that the movement is toward being a stranger in a new place, conducting oneself with care, modesty and a light footprint. In the presentation case, that might point to a room full of people you do not know well. We will practise reading such pairs fully in Lesson 8.

## Worked example C: a single changing line

Throws: 6, 7, 7, 8, 8, 8. Only line 1 is changing (an old yin).

- Lines 1 to 3: broken (changing), solid, solid. The lower trigram is **Wind**.
- Lines 4 to 6: broken, broken, broken: **Earth**.

Earth above Wind is **Hexagram 46, Pushing Upward**. The changing line 1 flips from broken to solid, so the lower trigram becomes solid, solid, solid: **Heaven**. Earth above Heaven is **Hexagram 11, Peace**. The story: a slow, patient ascent (Pushing Upward), with the first line, the beginning, about to flip into something that opens into Peace.

## Common mistakes

- **Mislabelling the line order.** The first throw is the *bottom* line. Many beginners write the first throw at the top.
- **Forgetting to flip.** The relating hexagram is made by flipping only the changing lines.
- **Counting heads rather than adding values.** Add the numbers.
- **Throwing until you like it.** Resist.
- **Reading only the hexagram name.** The name is a doorway. Read the judgement, the image and the lines.

## Practice

1. **Warm-up with no question.** Throw six lines on a day when you have no question at all. Build the primary and the relating hexagram, and simply practise the mechanics until each step is automatic.
2. **Three practice hexagrams.** Make three complete throws. For each, record the six totals, the primary hexagram, the changing lines and the relating hexagram. Check your lookups against the list in Lesson 4.
3. **Count your changing lines.** Over ten casts, note how many changing lines each had. Compare your distribution with the odds above. Small samples are noisy, but it is satisfying to watch the pattern emerge.
4. **Write a question and throw once.** Complete the full routine of Lesson 5 and this lesson. Resist reading the text for an hour, and just write down what *you* see in the two images.

## Reflection

- How did it feel to hand part of a decision over to a physical process? What did you notice in your body before and after each throw?
- Which was harder to accept: a hexagram with no changing lines, or one with many? Why?
- What did you write in the "my own state" line before throwing, and does it bias how you wanted the answer to look?
`,
  },
  {
    title: "Yarrow Stalks and Quick Methods",
    slug: "yarrow-stalks-and-quick-methods",
    description:
      "The traditional yarrow-stalk procedure explained honestly, how its probabilities differ from coins, and a survey of quicker methods and their trade-offs.",
    duration_minutes: 40,
    content: `## The older way, and the quick ways

The three-coin method is a modern convenience. The procedure described in the Appended Statements, one of the Ten Wings, uses a bundle of **yarrow stalks**, and for many centuries it was the standard way to consult the book. This lesson explains how that older method works, tells you honestly how it differs from coins, and then surveys a few quicker methods and what they gain and lose.

No method is "the real one" in any way that can be demonstrated. What matters is that your method is consistent, that you understand it, and that you practise it with sincerity. If someone tells you that only one procedure will work, it is a statement of belief or taste, not a fact.

## The yarrow-stalk method

Traditionally the stalks are dried yarrow, though any thin sticks of equal length will do for practice. You need **fifty stalks**. The method has a mathematical elegance that rewards patience.

Here is one common version of the procedure, described step by step. Variations exist in the details of hand positions, and you may meet different descriptions in different books.

**Preparation.** Set one stalk aside; it takes no part in the casting. This leaves **forty-nine**. Traditionally the stalks are held quietly for a moment while you ask your question.

**One "change"** (there are three changes for every line, so eighteen in a hexagram):

1. Divide the stalks at random into two heaps, left and right.
2. Take one stalk from the right heap and tuck it between two fingers of your left hand (traditionally the little and ring fingers). This is sometimes called the "human" stalk.
3. Count the left heap off in groups of four, until four or fewer remain. If it divides exactly, the remainder counts as four. Tuck the remainder into your left hand.
4. Do the same with the right heap and tuck that remainder in your hand.
5. Count what is in your hand. In the first change the total will always be **5 or 9**. Set these aside to one side.
6. Gather the remaining stalks and repeat the procedure. In the second and third changes the number set aside is **4 or 8**.

After three changes, count the stalks that remain and divide by four. The answer will always be **6, 7, 8 or 9**, which is the line. Equivalently, you can assign a value to each change: the smaller set-aside number (5 or 4) counts as 3, the larger (9 or 8) counts as 2, and add the three values. Three 3s make 9, three 2s make 6, and so on, exactly as with coins.

Do this six times, recording the lines from the bottom up, and you have your hexagram with its changing lines.

If this seems abstract, there is no substitute for sitting with fifty pencils or coffee stirrers and trying it. It takes about fifteen to twenty minutes for a complete hexagram. Many people find the slowness itself valuable: by the time the hexagram is complete, you have spent a long stretch holding your question in mind.

## How yarrow differs from coins

The structure of the yarrow procedure produces different probabilities from coins. This is a real, checkable feature that people sometimes forget, and it is worth knowing.

With **three coins**, as we saw in the last lesson, the chances are symmetric:

- 6, old yin: 1 in 8
- 7, young yang: 3 in 8
- 8, young yin: 3 in 8
- 9, old yang: 1 in 8

With **yarrow stalks**, the traditional procedure gives:

- 6, old yin: 1 in 16
- 7, young yang: 5 in 16
- 8, young yin: 7 in 16
- 9, old yang: 3 in 16

You can verify these from the procedure. The first change yields a 5 (the "3" value) three times in four, and a 9 (the "2" value) once in four. The second and third changes yield 4 and 8 with equal chances. Put these together and you get exactly the figures above.

What follows from them?

- **Overall, yin and yang lines are equally likely:** each has a total chance of one half in both methods.
- **A given line is a changing line one time in four in both methods.** The number of changing lines in a hexagram therefore follows the same distribution as with coins (most often one or two, and none about 18 percent of the time).
- **But the changing lines are not balanced.** In the yarrow method, an old yang line (9) is three times as likely as an old yin line (6). So changing lines in a yarrow reading tend to be solid lines turning to broken ones.
- **The stable lines are not balanced either.** A young yin line (8) is more common than a young yang line (7), by 7 to 5.

Some commentators have drawn symbolic lessons from this asymmetry, for example that the yarrow method gives a slight weight to movement from yang toward yin. Others think that is reading too much into arithmetic. Whatever you conclude, the honest summary is: **the two methods are not statistically identical, though both are fair in the sense that every one of the sixty-four hexagrams can occur.** Some traditionalists prefer yarrow for these reasons, or for the time it takes, and some modern readers prefer coins for their speed and symmetry. Both are legitimate choices.

## Quick methods and their trade-offs

Sometimes you want a short, light reading, for a daily practice or a smaller question. Here are some options.

### One coin, six throws

Toss a single coin six times, calling heads yang (solid) and tails yin (broken), building from the bottom. This is fast and easy but produces a hexagram **with no changing lines**, so you read only the primary hexagram. It is fine for a "hexagram of the day" practice, but you lose the relating hexagram and the line texts.

### Three coins, thrown once per line

This is simply the method of Lesson 6. It takes only a few minutes and is the best balance of speed and richness for most readers.

### The plum blossom method

A system of number-based divination called the Plum Blossom Numerology (*Meihua Yishu*) is traditionally associated with the Song-dynasty philosopher Shao Yong, though scholars debate whether he wrote it. It builds a hexagram from numbers you find around you, such as the time of day or a number you notice, rather than from throwing. One way to describe the method:

1. Take two numbers. Divide the first by 8 and keep the remainder (if there is no remainder, use 8). This gives the **upper trigram**, using the Early Heaven order: 1 Heaven, 2 Lake, 3 Fire, 4 Thunder, 5 Wind, 6 Water, 7 Mountain, 8 Earth.
2. Do the same with the second number to get the **lower trigram**.
3. Add the two numbers together and divide by 6, keeping the remainder (6 if there is none). This is the **changing line**, counted from the bottom.

For example, with the numbers 7 and 12: 7 gives Mountain (upper), 12 divided by 8 leaves 4, which is Thunder (lower), so the hexagram is Mountain above Thunder: Hexagram 27, Nourishment. The sum, 19, divided by 6 leaves 1, so line 1 is the changing line. Note that this method always produces exactly one changing line, which is a quite different pattern from coins or yarrow. Conventions differ as to which number gives the upper or lower trigram, so decide on one and be consistent.

### Apps and websites

Digital tools can produce a hexagram in seconds using a random number generator. If the program imitates the coin or yarrow odds, the result is, statistically speaking, as good as physical casting. Many people feel the physical act matters, because it slows you down and makes the reading an event. Use digital tools where convenient, and do not feel you are cheating.

## Choosing your method

For this course we use the three-coin method for worked examples. But try the others. You may find that yarrow suits a major question and coins suit a regular practice. You may find that the quick one-coin method is enough for a morning check-in. Practise until the mechanics are automatic, so your attention can go to the reading.

Whichever you choose, avoid two traps. One is **method-hopping**: switching methods because a hexagram did not suit you. The other is **method-worship**: becoming so absorbed in the correct procedure that you forget the purpose, which is to think well about your life.

## Practice

1. **Try yarrow.** Gather fifty thin sticks (matchsticks, skewers, coffee stirrers). Perform one full yarrow casting, with a real or a practice question. Record the three change totals for each line. Notice how long it takes and how it feels compared to coins.
2. **Check the arithmetic.** Perform just the first change of the yarrow method ten times (no need to finish the line) and record whether you get 5 or 9. About three-quarters should be 5. How close do you get?
3. **Plum blossom.** Choose two numbers from your day (for instance the time on the clock and a house number) and construct a hexagram with a changing line using the method above. Read it as you would any other.
4. **Compare methods.** Ask the same type of question (different days, not repeated) by three methods over a week, and record how each felt in use, not what hexagram you got.

## Reflection

- What did you notice about the pace of the yarrow method compared with coins? What did slowness give you, if anything?
- Do you feel a method's physical ritual matters to the quality of your attention, or is it just habit? How would you test this honestly?
- What is your own plan for which method you will use for everyday questions, and which, if any, for important ones?
`,
  },
  {
    title: "Changing Lines and the Relating Hexagram",
    slug: "changing-lines-and-the-relating-hexagram",
    description:
      "How to read the primary hexagram, the moving lines and the relating hexagram as one story, with a clear working method for zero to six changing lines.",
    duration_minutes: 35,
    content: `## Where the book comes alive

A hexagram without changing lines is a portrait. A hexagram with changing lines is a short film. The lines that are about to turn, and the second hexagram they lead to, turn a snapshot of your situation into something with motion, tension and direction. This is the feature that makes the I Ching feel so different from a deck of cards or a set of runes, and learning to read it well is the most important technical skill in the course.

## Three characters in the story

When a reading has changing lines, you have three things to hold together.

1. **The primary hexagram** (sometimes called the present or original hexagram). This is the situation as it stands. It sets the scene, and its name, judgement and image are the backdrop to everything else.
2. **The changing lines.** These are the points of greatest pressure and movement within the situation. Think of them as the spots where the structure is flexing. Each has its own line text, which is often the most specific and practical part of a reading.
3. **The relating hexagram** (also called the resulting, secondary or future hexagram). It is made by flipping the changing lines, and it shows where the situation is heading, or what it is becoming, or a second perspective on what is going on.

A useful way to hold them is as a three-act story:

- **Act one: the setting.** "This is the situation." (primary)
- **Act two: the pivot.** "This is where it is moving, and this is what that moment asks of you." (changing lines)
- **Act three: the becoming.** "This is the direction, the tendency, or the situation seen again." (relating)

## What the relating hexagram is, and isn't

The word "future" is often used for the relating hexagram, and it is a little misleading. A better way to say it is that the relating hexagram shows **the tendency of the situation if the change you are in goes through**. It is a possibility and a direction, not a scheduled event. It also, frequently, works as a mirror: the same events seen from a different angle, with the changing lines showing the bridge between the two views.

The relating hexagram also helps you with one subtle thing: **the quality of the change.** Compare Following changing to Standstill and Following changing to Peace. In the first, a willingness to follow might lead into stuck, blocked circumstances. In the second, it would lead to a flowering. The destination colours how you read the journey.

## Which trigram changed?

A neat tool for quick reading: notice **which trigram the changing lines belong to.**

- If the changing lines are in the **lower trigram** (lines 1 to 3), the change begins within you or in the foundations of the situation. Your own attitude, resources or footing are shifting.
- If the changing lines are in the **upper trigram** (lines 4 to 6), the change comes in the circumstances, in what is outside you or ahead of you.
- If both change, inner and outer are shifting together.

In Lesson 6, Example B, Grace changed to The Wanderer through lines 1 and 4: one line in each trigram, so the inner and outer are both moving, and the two trigrams, Fire and Mountain, trade places.

## What to read: a working method

Traditions differ on which texts to read when there are changing lines. Some Western translators suggest reading all the changing lines and then the relating hexagram. A well-known Chinese scheme, attributed to the Song-dynasty scholar Zhu Xi, is more selective, and varies the emphasis according to how many lines change. You may see yet other variations. There is no single "correct" way, and the right approach is to **choose a method, state it, and use it consistently** so you can learn from your own results.

Here is a clear method for this course. It draws on the traditional scheme, adapted for a reader who wants to read widely but stay focused.

**Always begin with the primary hexagram's name, image and judgement.** This sets the scene.

**No changing lines.** The primary hexagram is the whole message. Read its judgement and image slowly, and take its structure seriously (Lesson 4). A reading with no changing lines is traditionally read as a situation that is stable for now, and the advice is to settle into what the hexagram describes. It is not a lesser reading.

**One changing line.** The text of that line is the centre of the reading. Read it as the specific counsel for the moment, within the setting of the primary hexagram. Then look at the relating hexagram as the direction of travel.

**Two changing lines.** Read both line texts. In the traditional scheme the **upper** one takes the lead, the thinking being that the higher line speaks to the more advanced stage of the process. Many modern readers also treat the two as a sequence, first the lower and then the upper, and ask how the second follows from the first. Then read the relating hexagram.

**Three changing lines.** Here you have a real turning point, with the situation poised about halfway between two hexagrams. In the traditional scheme, read the judgements of **both** the primary and the relating hexagram, with the primary as the present and the relating as the outcome. The line texts are supporting colour, and the **middle** changing line, in particular, is often the hinge. Many readers still read all three line texts, which is a good approach so long as you do not drown in detail.

**Four or five changing lines.** The weight now shifts to the relating hexagram, since most of the original has transformed. In the traditional scheme, you read the texts of the lines that did **not** change, as they appear in the relating hexagram (with four changing lines, the lower of the two unchanged lines gets priority; with five, the single unchanged line). In practice, use the relating hexagram's judgement and image as your main text, and the unchanged lines as the particular counsel.

**Six changing lines.** The situation is turning completely. Read the relating hexagram as the main message, and treat the primary as what is being left behind. For the first two hexagrams, The Creative and The Receptive, the old text has a special extra passage for the case where every line changes: for The Creative, an image of a flight of dragons with no leader, read as good fortune when no one needs to dominate; for The Receptive, a word about lasting perseverance. Look for these in a translation.

If you are tracing the Zhu Xi scheme to its source for four, five or six lines, check a scholarly translation, as the details are described differently in different books. The central idea to hold on to is that **the more lines that change, the more weight falls on the relating hexagram.**

## An example: Grace becoming The Wanderer

Suppose you asked, *How might I approach the opening evening of the exhibition?*, and your throws gave the Lesson 6 example: Grace, with lines 1 and 4 changing, becoming The Wanderer.

**The setting: Grace.** The primary hexagram is about adornment and presentation: Fire beneath a mountain, light on the slopes. Form matters here, but not at the cost of substance.

**The pivot: lines 1 and 4.** In many translations, the first line of Grace has to do with adorning the toes, and with leaving behind a carriage to walk: a person choosing the plain, humble way over an impressive one. The fourth line has a puzzling image: a white, plain, unadorned look, and a white horse with wings, someone who might be mistaken for a raider but is really a suitor. Read in the spirit of the traditional commentaries, the two lines can suggest: *beginning with the plain and honest, and, at the crossing into the public sphere, letting a pure simplicity speak for itself even when it might be misread.* Since line 4 is the upper of the two, it leads.

**The becoming: The Wanderer.** Fire on the mountain, someone moving through unfamiliar ground. The counsel is to be modest, courteous and careful with the host. For an exhibition opening, this might mean: *Do not try to impress. Be a gracious guest in your own show, keep a light touch, and look after your small needs (your notes, your rest).*

Notice what this does *not* say. It does not say the evening will go well or badly. It describes a stance, and the reader (you) draws a few concrete actions from it. That is the proper use of a reading.

## Reading the shape of the change

When you have both hexagrams, spend a few minutes comparing them. Try these questions.

- **What is lost and what is gained?** Compare the two trigram pairs. In Following to Standstill, the lower trigram goes from Thunder to Earth and the upper from Lake to Heaven. What changed, and what stayed the same?
- **Is the movement toward ease or tension?** Some changes (Standstill to Peace, say) suggest relief, others (Peace to Standstill) the reverse.
- **Are the images related?** Often the primary and relating hexagrams share a trigram, giving a thread to follow.
- **Does it feel like a gentle drift or a turning?** One changing line is a nudge, four is a transformation.

## Cautions

- **Do not treat the relating hexagram as a verdict.** It is a tendency, and your conduct can change the outcome. Indeed, the point of the changing-line text is to tell you how to conduct yourself in the movement.
- **Do not skip the primary hexagram.** Beginners often rush to the changing lines and the relating hexagram. The setting matters.
- **A frightening relating hexagram is not a curse.** Hexagrams such as Splitting Apart, Standstill or Oppression describe periods of difficulty, and each comes with advice on how to meet it. Lesson 16 returns to this.
- **Too many texts can fog the picture.** If you have four lines, two judgements and an image to hold, write a one-sentence summary of each, then a final synthesis in your own words.

## Practice

### Relating hexagram drill

For each set of throws, find the primary hexagram, the changing lines and the relating hexagram. Throws are listed from the first (bottom) line to the sixth.

- 9, 8, 8, 7, 7, 6
- 7, 8, 6, 8, 8, 7
- 8, 8, 7, 6, 7, 7
- 6, 6, 6, 6, 6, 6

The answers, in order: 17 Following with lines 1 and 6 changing, becoming 12 Standstill; 27 Nourishment with line 3 changing, becoming 22 Grace; 53 Development with line 4 changing, becoming 33 Retreat; 2 The Receptive with all six lines changing, becoming 1 The Creative.

### Exercises

1. **Trigram story.** For each pair in the drill above, describe what happens to each trigram (for example, Lake becomes Heaven).
2. **One reading, three levels.** With a real casting that has at least one changing line, write a one-sentence summary of the primary hexagram, of each changing line, and of the relating hexagram. Then write a short paragraph linking them.
3. **Choose your method.** Write down in your journal which changing-line method you will use, in your own words, and stick to it for the next month of readings.

## Reflection

- Think of a significant change in your life. If you had to name the primary situation, the pivot and the becoming, what would they be?
- Which do you find harder to hold in a reading, the present situation or the direction of change? Why?
- Where in your life are you at the "turning point" now, and what would "meeting it well" look like?
`,
  },
  {
    title: "The Sequence: Pairs and the Two Canons",
    slug: "pairs-and-the-two-canons",
    description:
      "The verifiable pair structure of the King Wen sequence, the Upper and Lower Canons, and the binary arrangement that interested Leibniz.",
    duration_minutes: 30,
    content: `## Why the order matters

Hexagrams are usually numbered 1 to 64 in the **King Wen sequence**, the received order that you find in nearly every printed edition. As we saw in Lesson 1, the name is traditional, and the Mawangdui silk manuscript shows that other orders were once in circulation. But the received order has a remarkable internal structure, and it is the one that every translation you will read follows. Knowing its design will help you study the sixty-four hexagrams with some sense of pattern instead of as a flat list.

## Thirty-two pairs

Look at the sequence two at a time: 1 and 2, 3 and 4, 5 and 6, and so on, up to 63 and 64. The hexagrams come in **thirty-two consecutive pairs**, and within each pair there is a precise structural relationship. It is one of the most verifiable facts about the book.

**Pairs by inversion (28 pairs).** Take a hexagram and turn it upside down, so the top line becomes the bottom line and the bottom becomes the top. For most hexagrams, you get a different hexagram, and that is its partner. Peace (Earth above Heaven) turned upside down becomes Standstill (Heaven above Earth). Difficulty at the Beginning turned over becomes Youthful Folly. Waiting becomes Conflict. Following becomes Work on What Has Been Spoiled. The relationship is more than clever geometry: the two hexagrams in such a pair often describe the same situation viewed from opposite sides, or two successive stages, or a problem and its answer.

**Pairs by opposites (4 pairs).** Eight hexagrams look exactly the same when turned upside down, because their lines are symmetrical: The Creative, The Receptive, Nourishment, Preponderance of the Great, The Abysmal (Water), The Clinging (Fire), Inner Truth and Preponderance of the Small. Inverting them gives nothing new, so they are paired instead with their **line-by-line opposite**: every solid line becomes broken and every broken line becomes solid. This produces four pairs:

- The Creative (1) and The Receptive (2)
- Nourishment (27) and Preponderance of the Great (28)
- The Abysmal (Water) (29) and The Clinging (Fire) (30)
- Inner Truth (61) and Preponderance of the Small (62)

So the arithmetic is: **28 pairs by inversion plus 4 pairs by opposites makes 32 pairs, covering all 64 hexagrams.** (The eight hexagrams that are their own inversions are the ones that form the four opposite pairs.)

Whether the early editors of the book designed the order consciously or the pattern emerged from their choices is a historical question that scholars cannot fully settle. The structure itself, though, is plain to see once you know to look.

## Reading pairs together

This structure suggests a technique that many readers find valuable. When you draw a hexagram, **look at its partner.** It is not "the answer", but it can be a revealing second view.

- **Two sides of one situation.** Peace and Standstill describe the same meeting of Heaven and Earth, one in which the forces mingle, the other in which they drift apart.
- **Before and after, cause and consequence.** Waiting often leads into Conflict if it is not handled well. Splitting Apart is followed by Return.
- **The other person's view.** A popular modern technique treats the inverted hexagram as how the situation looks from the other side of the table, the way a conflict looks to your opponent. This is a modern interpretive habit, not a classical rule, but it has helped many readers to be fairer.
- **A pair as a lesson.** Some pairs seem to teach by contrast: Modesty and Enthusiasm, Decrease and Increase, The Well and Oppression.

In the next four lessons, the hexagrams are taught in pairs, eight pairs to a lesson, so you will meet each hexagram with its twin.

## The traditional story of the sequence

The *Xugua*, the "Sequence of the Hexagrams" in the Ten Wings, tries to explain why each hexagram follows its predecessor, as a continuous story. It begins with Heaven and Earth, the opening of the world, which produce all things; then comes the difficult emergence of life (Difficulty at the Beginning); the need for education (Youthful Folly); the need for nourishment and patience (Waiting); the quarrels that follow (Conflict); the gathering of an army (The Army); and the bonds that hold groups together (Holding Together). The story continues through peace and decline, community and wealth, to the end, where Before Completion closes the book in an unfinished state, so the cycle may begin again.

Readers have found the Xugua's explanations illuminating in some places and strained in others. It is best treated as an early, interesting attempt to read the order as a narrative, one that can sharpen your sense of how each hexagram relates to its neighbours, rather than as the definitive reason for the arrangement.

## The Upper and Lower Canons

The book is traditionally divided into two parts: the **Upper Canon** (hexagrams 1 to 30) and the **Lower Canon** (hexagrams 31 to 64). In Chinese they are often called the upper and lower "scriptures" or sections, and the Ten Wings that comment on the hexagrams follow the same division. The Upper Canon contains 30 hexagrams (180 lines) and the Lower Canon 34 (204 lines).

A traditional way of understanding the division, found in the Xugua, is that the Upper Canon begins with Heaven and Earth and concerns the world of nature and basic conditions of existence, while the Lower Canon begins with Influence (31) and Duration (32), the hexagrams of courtship and marriage, and concerns the world of human relationships and affairs. The Upper Canon ends with The Abysmal (Water) and The Clinging (Fire), two pure trigram hexagrams standing for the great forces of the cosmos. The Lower Canon ends with After Completion and Before Completion, the hexagrams of a task finished and a task unfinished.

This is a **traditional organising idea**, not a scientific fact about the text. The division may have been partly editorial, and the point at which it falls is a convention. It is still a useful mental map: the first thirty hexagrams lean toward cosmic and foundational situations, and the later ones toward the conduct of human life in society, though there is plenty of overlap.

## Another order: the binary arrangement

You may also see the hexagrams in a different arrangement, the **binary** or "Fuxi" order, associated with the Song-dynasty scholar Shao Yong. In this arrangement they are generated by repeated doubling: a line divides into yin and yang, each of those divides again, and so on until there are six levels. The result is a regular, orderly progression.

In the seventeenth century, the philosopher and mathematician Gottfried Wilhelm Leibniz received a copy of this diagram through correspondence with a Jesuit scholar in China and recognised that, if one reads the solid line as 1 and the broken line as 0, the arrangement counts through the numbers from 0 to 63 in binary. This is a striking correspondence. Two points need care, however. First, Leibniz noticed the pattern in the diagram, and it fits his own binary arithmetic, which he had developed himself. Second, **Shao Yong did not do binary arithmetic**: the diagram was made for philosophical reasons, as a picture of the unfolding of yin and yang, and the binary reading is a later discovery about it. The binary arrangement is also *not* the King Wen order that every reading text follows.

## Using this structure

- **Learn in pairs.** When you study a hexagram, always glance at its partner and ask what question the pair together is asking.
- **Notice the neighbours.** The hexagrams on either side of a pair often resonate with it, as the Xugua suggests.
- **Use the canons as a map.** If you are drawn to the Upper Canon hexagrams, your questions may be about conditions and foundations. In the Lower, human relationships.
- **Do not overinterpret the numbers.** The number of a hexagram carries no meaning of its own. It is a place in a sequence. Resist numerology.

## Practice

### Find the partners

Turn each of these hexagrams upside down and identify its partner. The lines are given bottom to top, so inversion means reading them top to bottom.

- Peace: ⚊ ⚊ ⚊ ⚋ ⚋ ⚋
- The Well: ⚋ ⚊ ⚊ ⚋ ⚊ ⚋
- Development: ⚋ ⚋ ⚊ ⚋ ⚊ ⚊
- After Completion: ⚊ ⚋ ⚊ ⚋ ⚊ ⚋

The answers: Standstill; Oppression; The Marrying Maiden; Before Completion.

### Exercises

1. **Spot the self-inverse.** Check that The Abysmal (Water), ⚋ ⚊ ⚋ ⚋ ⚊ ⚋, looks the same upside down, and find its line-by-line opposite.
2. **Pair meditation.** Choose one pair from Hexagrams 1 to 16 (read the descriptions in the next lesson), and write half a page on how the two hexagrams relate: before and after? two views? a problem and a remedy?
3. **Canon check.** Using the list of hexagram names, decide for ten hexagrams whether each feels like a "cosmic situation" or a "human relationship situation". Compare with which canon it falls in.

## Reflection

- Which pair of opposites do you most live between at the moment: ease and blockage, gathering and dispersal, action and stillness?
- If you imagine the other person in a conflict reading the inverted hexagram, what might they see that you do not?
- What does it mean to you that the book ends with an unfinished hexagram, and not a finished one?
`,
  },
  {
    title: "The Hexagrams, Part One: 1 to 16",
    slug: "hexagrams-1-to-16",
    description:
      "From The Creative and The Receptive to Enthusiasm: sixteen hexagrams of beginnings, learning, waiting, conflict, community and the high points of a cycle, taught in pairs.",
    duration_minutes: 55,
    content: `## How to use the four hexagram lessons

Lessons 10 to 13 teach all sixty-four hexagrams, sixteen to a lesson, in King Wen order and in pairs (Lesson 9 explained the pair structure). For each hexagram you will find its number, name and structure, then a short teaching in two parts: first the situation and how the hexagram counsels you to act, then its shadow side and a question for reflection.

A few notes on how to use them.

- **These are original descriptions, not translations.** They capture the heart of each hexagram in the spirit of the tradition. When you consult a hexagram, read your translation's judgement, image and line texts alongside these notes, and let the two illuminate one another.
- **The structure line** under each name gives the trigram pairing and the six lines from the bottom up, with ⚊ for solid and ⚋ for broken.
- **Do not memorise.** Read a few hexagrams at a time, then return to them as they come up in your readings. Understanding comes from meeting each one in a real situation.
- **Every hexagram has two faces.** It describes a favourable way to meet its situation, and a way that goes wrong. The "shadow side" is not a prediction. It is a warning label.
- **The questions are for your journal.** Take one a day if you like.

This lesson covers Hexagrams 1 to 16, which belong to the first half of the Upper Canon. Many of them deal with fundamentals: creation, beginnings, learning, waiting, conflict, organisation and community, then the high and low points of a cycle.

## Pair 1: The Creative and The Receptive

These are the two great poles of the book, line-by-line opposites. Everything else is some mixture of them.

### 1. The Creative

*䷀ 乾 Qián. Heaven above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚊ ⚊ ⚊.*

This is pure yang: Heaven doubled, the sky turning without rest. It is the energy of initiative, vision and directed power, the force that starts things. In its lines the book pictures a dragon passing through stages: hidden at first, then visible, then watchful at the threshold, testing the depths, flying free, and finally overreaching. The counsel is to act on your vision, and to do so with discipline and timing, so that your strength moves with the time instead of against it. Strength used with integrity moves without strain.

**Shadow side.** The dragon that flies too high. Pride, relentless pushing, leadership that cannot listen, and the burnout of someone who has mistaken constant force for strength. **Ask yourself:** What do I want to begin, and what discipline will stop my energy from scattering?

### 2. The Receptive

*䷁ 坤 Kūn. Earth above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚋ ⚋ ⚋.*

Pure yin: Earth upon Earth, the broad ground that carries everything. It is receptivity, devotion and support, the strength that yields and so can hold. Where The Creative initiates, The Receptive completes: it takes the seed and gives it a world to grow in. Its first line warns of frost underfoot, so ice is coming, which teaches attention to early signs. The hexagram counsels patience, generosity and willingness to be shaped, and to let others lead where they are ready to.

**Shadow side.** Passivity and self-erasure: serving so completely that you lose your own direction, or following whoever pushes hardest. **Ask yourself:** What has been entrusted to me that I should hold and nurture, and where am I pushing when I should be yielding?

## Pair 2: Difficulty and Youth

An inverted pair: the first hexagram is the tangle of beginning, the second the confusion of not yet knowing.

### 3. Difficulty at the Beginning

*䷂ 屯 Zhūn. Water above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚋ ⚊ ⚋.*

Thunder beneath rain: a seed pushing through heavy, wet soil. New growth meets resistance, and the confusion is normal and not a sign to quit. The traditional counsel is not to rush ahead but to establish order, gather helpers and take one small step at a time. In the line texts a traveller hesitates, and another chases deer with no guide into the forest. These are portraits of impatience and going alone. Keep your aims modest while the foundations form.

**Shadow side.** Two opposite errors: bulldozing forward to escape the discomfort, or giving up because it is hard. **Ask yourself:** What is the smallest sound step I can take now, and who could help me take it?

### 4. Youthful Folly

*䷃ 蒙 Méng. Mountain above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚋ ⚋ ⚊.*

A spring at the foot of a mountain: water that has not yet found its course. Not knowing is where learning starts. The judgement is traditionally read as saying that the student must seek the teacher, and that sincere questions matter more than quick answers. This is the hexagram of the beginner's mind, and it counsels humility, curiosity and doing the practice before judging it. It can also apply to the teacher, who must not nag or lecture, but wait for the sincere question.

**Shadow side.** The overconfidence of the half-learned, or its opposite: the eternal student who asks again and again without ever acting on the answer. **Ask yourself:** Where am I pretending to know, and what question am I afraid to ask?

## Pair 3: Waiting and Conflict

An inverted pair: when waiting goes sour, conflict follows.

### 5. Waiting

*䷄ 需 Xū. Water above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚋ ⚊ ⚋.*

Clouds gathering in the sky: rain is coming, but not yet. The moment is not ripe, and the hexagram counsels sincere, confident waiting. It is not passivity. You keep yourself nourished, rested and ready, and you do not force a crossing before the water is calm. In the line texts the one who waits moves step by step closer to the danger: in the meadow, on the sand, in the mud, and at last at the edge of the pit. Each stage asks for a different kind of steadiness.

**Shadow side.** Anxious waiting, which is worry dressed as patience, and the opposite error of rushing the crossing out of impatience. **Ask yourself:** How can I nourish myself while the time for action has not yet come?

### 6. Conflict

*䷅ 訟 Sòng. Heaven above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚊ ⚊ ⚊.*

Heaven above and water below, moving in opposite directions: two wills that cannot find a common course. The hexagram counsels honesty and restraint. State your case clearly and then look for a settlement, ideally with a fair arbiter, while goodwill remains. The judgement advises stopping at the midpoint, because a quarrel carried to the end rarely brings real victory. A line near the top warns that what is won by dispute may be snatched away again.

**Shadow side.** Righteousness as identity, a need to win that outlasts the issue, and the way litigation can become a way of life. **Ask yourself:** What would a fair settlement look like, and what am I really defending beneath the argument?

## Pair 4: The Army and Holding Together

An inverted pair: the organised force and the voluntary bond. Each has a lone yang line that serves as its ruler.

### 7. The Army

*䷆ 師 Shī. Earth above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚋ ⚋ ⚋.*

Water stored within the earth: power held in reserve, as an army's strength is stored in its ranks. The single yang line in the second place commands the yin lines around it, a general with a trusting army. Collective effort needs order and a leader worthy of trust, and the hexagram counsels a just cause, steady leadership, and care for the wellbeing of the people you lead. Avoid reckless force.

**Shadow side.** Discipline used to cover bullying, the habit of seeing every situation as a battle, and the exhaustion of those who are led. **Ask yourself:** Is my cause fair, and are the people who depend on me being looked after?

### 8. Holding Together

*䷇ 比 Bǐ. Water above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚋ ⚊ ⚋.*

Water resting on the earth, flowing into every hollow. Bonds form around shared sincerity, and the hexagram is about choosing your allies wisely and committing wholeheartedly. The single yang line in the fifth place is the centre around which the others gather. Seek connection early and with an honest heart, because hesitating too long can leave you alone. Offer trust first and join with those whose values match your own.

**Shadow side.** Clinging out of fear of being alone, joining a group for security and not for conviction, and loyalty that has stopped asking questions. **Ask yourself:** Who truly shares my values, and am I offering trust or only asking for it?

## Pair 5: The Small and the Careful

An inverted pair: gentle restraint, then careful conduct near great power.

### 9. The Taming Power of the Small

*䷈ 小畜 Xiǎo Chù. Wind above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚋ ⚊ ⚊.*

Wind drifting across the sky, gathering the clouds, but no rain yet. A single yin line in the fourth place gently holds back five yang lines, which is the image of small, patient influence restraining something much greater. Progress is gradual and gentle persuasion works better than pressure. The counsel is to attend to details, keep steady and not expect a breakthrough yet.

**Shadow side.** Frustration at the slow pace, dithering that passes for restraint, and trying to force the rain. **Ask yourself:** What small act of care can I do today, and where am I trying to force what is not yet ripe?

### 10. Treading

*䷉ 履 Lǚ. Heaven above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚊ ⚊ ⚊.*

A lake beneath the sky: the gentle meets the strong with respect. You are walking close to something powerful, which the old texts picture as treading on the tail of a tiger. Good manners, clear conduct and composure keep you safe, and the tiger does not bite. The counsel is to be calm, courteous and clear about your place in the situation.

**Shadow side.** Servility that is really fear, or the opposite recklessness of someone who forgets how much power is nearby. **Ask yourself:** Whom or what am I walking close to, and how can I be both courteous and unafraid?

## Pair 6: Peace and Standstill

The most famous inverted pair: the same two trigrams, Heaven and Earth, meeting or parting.

### 11. Peace

*䷊ 泰 Tài. Earth above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚋ ⚋ ⚋.*

Earth above, Heaven below: the heavy element above descends while the light one rises from below, so the two meet and mingle. All things prosper, and this is a season of ease, cooperation and growth. The judgement speaks of the small departing and the great arriving. The counsel is to use the favourable current well, to enjoy and share the good times, and to build what will last. A line near the top warns that a city wall can fall back into its moat, so peace needs maintenance.

**Shadow side.** Complacency, the belief that ease is permanent, and the neglect of what made the good times possible. **Ask yourself:** What could I build with this ease that will outlast it?

### 12. Standstill

*䷋ 否 Pǐ. Heaven above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚊ ⚊ ⚊.*

Heaven above, Earth below: the two drift apart, each going its own way. Communication has broken down and the way is blocked. This is a time to conserve and not to push. The judgement advises against chasing gain in a closed season, and the counsel is to withdraw quietly, hold to your principles and avoid empty compromise. The tide does turn, and the hexagram's last lines speak of the standstill itself being overturned.

**Shadow side.** Bitterness, cynicism, and mistaking a passing season for a permanent condition. **Ask yourself:** What do I need to protect right now, and how will I recognise when the tide begins to turn?

## Pair 7: Fellowship and Great Possession

An inverted pair: gathering people, then holding wealth. Each has a single yin line as its ruler.

### 13. Fellowship

*䷌ 同人 Tóng Rén. Heaven above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚊ ⚊ ⚊.*

Fire rising to meet the sky: a shared flame. People united by a common cause, and open-hearted cooperation succeeds where cliques fail. The single yin line in the second place sits among five yang lines, the soft centre that others gather around. The judgement speaks of fellowship in the open, and the counsel is to gather around goals big enough to include everyone, to look for what you share, and to meet others beyond narrow loyalties.

**Shadow side.** Cliques, and fellowship that is held together only by a common enemy. **Ask yourself:** Where do I share a real cause with people outside my usual circle?

### 14. Great Possession

*䷍ 大有 Dà Yǒu. Fire above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚊ ⚋ ⚊.*

The sun high in the sky, shining on everything below. Resources and recognition are yours, and the task now is to hold them with modesty. The single yin line in the fifth place is a gentle ruler, around whom the strong gather. Great good fortune follows when abundance is shared and pride is kept in check. The counsel is to use what you have for the common good and to stay humble about your success.

**Shadow side.** Pride, hoarding, and the quiet way possessions begin to possess their owner. **Ask yourself:** What am I holding that was really meant to be shared?

## Pair 8: Modesty and Enthusiasm

An inverted pair: quiet worth and rousing energy. Each has a lone yang line as its ruler.

### 15. Modesty

*䷎ 謙 Qiān. Earth above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚋ ⚋ ⚋.*

A mountain hidden inside the earth: great height, quietly held. True worth does not need to announce itself. The judgement says that modesty brings success, and that what is high is lowered and what is low is raised in time. Many commentators note that this is the one hexagram whose lines are all favourable. The counsel is to give credit freely, avoid boasting, and let your work speak.

**Shadow side.** False modesty, which is pride in disguise, and the kind of self-erasure that avoids all risk by refusing to be seen. **Ask yourself:** Where am I either boasting, or hiding behind humility?

### 16. Enthusiasm

*䷏ 豫 Yù. Thunder above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚊ ⚋ ⚋.*

Thunder rolling out over the earth, waking everything up. Shared excitement and music move people into action, and energy is easy to gather. It is good to set things in motion, but the hexagram's counsel is to back enthusiasm with real organisation, and to channel high spirits into steady commitments before the mood passes. It is the hexagram of momentum and of the joy that makes work feel light.

**Shadow side.** Hype, mood-driven decisions, and the hangover that follows when the music stops. **Ask yourself:** What commitment can I make today, while the energy is high, that I will still honour when it is low?

## Practice

1. **A hexagram a day.** For the next sixteen days, take one hexagram each day in order. In the morning, read it. In the evening, write a few lines on where it showed up, in your day, in people around you, or in a thought you had.
2. **Pair journaling.** Choose two pairs that interest you. For each, write a paragraph on how the two hexagrams relate, and a second paragraph on a time in your life when you moved from one to the other.
3. **Compare with a translation.** Take three hexagrams from this lesson and read the judgement and image in your chosen translation. Mark where the translator's wording agrees with these notes and where it differs. Do not decide which is right.
4. **Cast and recognise.** Make a casting with a real question. If the result falls in 1 to 16, read the notes and your text, and write what you see in the two images before looking at anything else.

## Reflection

- Which hexagram in this lesson do you find most difficult to sit with, and which do you find most inviting? What does the contrast tell you?
- Where in your life are you in a season of Waiting, and where in a season of Peace? Which do you trust more?
- Of the sixteen, which one would you most like to practise embodying this week?
`,
  },
  {
    title: "The Hexagrams, Part Two: 17 to 32",
    slug: "hexagrams-17-to-32",
    description:
      "From Following to Duration: hexagrams of adaptation and repair, decisive action, loss and return, innocence and restraint, and the twin figures of Water and Fire.",
    duration_minutes: 55,
    content: `## The middle of the Upper Canon, and the crossing

This lesson covers Hexagrams 17 to 32. Hexagrams 17 to 30 are the remainder of the Upper Canon, and the lesson ends with the first two hexagrams of the Lower Canon, Influence and Duration, which begin the traditional "human" half of the book. Along the way you will meet hexagrams of adaptation and repair, of decisive action and refinement, of loss and return, of innocence and restraint, and of the two great pure trigram figures, Water and Fire.

As in the previous lesson, each entry gives the structure, then a description of the situation and the counsel, then the shadow side and a question. Remember that the structure line lists the six lines from the bottom up, with ⚊ for solid and ⚋ for broken.

## Pair 9: Following and Work on What Has Been Spoiled

An inverted pair: how we follow, and what decays when we follow or inherit without care.

### 17. Following

*䷐ 隨 Suí. Lake above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚊ ⚊ ⚋.*

Thunder beneath the lake: rest following movement. The traditional image suggests that at nightfall one goes indoors to rest, in harmony with the rhythm of the day. To lead you must first learn to follow: adapt to the time, and choose carefully whom or what you follow. The judgement promises supreme success through steadfastness, but the following must be honest, since a person only gives their loyalty well where they can genuinely respect.

**Shadow side.** Following the crowd, opportunism, and losing your own centre in the effort to be agreeable. **Ask yourself:** Whom or what am I following right now, and do I honestly respect it?

### 18. Work on What Has Been Spoiled

*䷑ 蠱 Gǔ. Mountain above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚋ ⚋ ⚊.*

Wind blowing at the foot of the mountain, stirring what has stagnated. Something inherited has decayed through neglect, a family pattern, an old organisation, a project, a habit, and it can be mended with deliberate effort. The judgement advises thinking carefully about the cause before and after you act, and the line texts often speak of repairing what a parent left undone. The counsel is to face old problems directly and repair them thoughtfully, not defensively.

**Shadow side.** Blame, defensiveness, and the reformer's temptation to turn repair into a crusade. Also the opposite: painting over the cracks. **Ask yourself:** What have I inherited, in habit, relationship or work, that needs mending, and what actually caused the decay?

## Pair 10: Approach and Contemplation

An inverted pair: moving closer, then standing back to see.

### 19. Approach

*䷒ 臨 Lín. Earth above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚋ ⚋ ⚋.*

The earth bending down over a lake: care leaning in. A favourable influence draws near and is growing, and you are invited to meet it with warmth and good conduct. The hexagram carries a reminder, though, that every season turns, and the judgement notes a time when the tide will fall back. The counsel is to make the most of this period of growth and to stay alert for the change.

**Shadow side.** Overreaching during a rising tide, or enjoying it so completely that you do not prepare for its ebb. **Ask yourself:** What opportunity is drawing near, and what will I do with it before the season turns?

### 20. Contemplation

*䷓ 觀 Guān. Wind above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚋ ⚊ ⚊.*

Wind sweeping over the land, seeing and being seen. You step back to take a wide view, and the hexagram is about perspective, observation and the power of example. The judgement speaks of washing the hands before an offering, which suggests sincerity at the beginning of a rite, so that others are moved by what they see in you. The counsel is to look closely before acting and to be mindful of the impression you leave.

**Shadow side.** Becoming a spectator who never acts, or becoming self-conscious about how you are seen. **Ask yourself:** What am I looking at, what am I overlooking, and what does my conduct teach those who watch me?

## Pair 11: Biting Through and Grace

An inverted pair: substance and form, justice and beauty.

### 21. Biting Through

*䷔ 噬嗑 Shì Kè. Fire above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚊ ⚋ ⚊.*

Lightning and thunder together: swift, clear force. The shape of the hexagram resembles an open mouth with something lodged between the teeth. An obstruction stands between you and harmony, and you are called to bite through it cleanly and fairly. The hexagram has a legal flavour, since it deals with punishment and clearing disputes, and the counsel is to address the problem directly, to be firm without being harsh, and not to leave the matter half-done.

**Shadow side.** Harshness, punishing too much or for too long, or its opposite, stepping around the obstruction because the confrontation is unpleasant. **Ask yourself:** What obstruction am I avoiding, and how could I address it with clarity and fairness?

### 22. Grace

*䷕ 賁 Bì. Mountain above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚋ ⚋ ⚊.*

Fire at the foot of the mountain, lighting up its slopes. Beauty adorns what is already sound, and presentation matters, but it should never replace substance. The judgement says that small matters are helped by adornment, which is a reminder that grace is good for details and not for the foundations. The counsel is to take care with form and style, and to let them serve what is real.

**Shadow side.** Vanity, polish without content, and mistaking the decoration for the thing itself. **Ask yourself:** What is real here that I am dressing up, and does the dressing serve it or hide it?

## Pair 12: Splitting Apart and Return

An inverted pair, and one of the book's clearest statements about cycles: the last yang line is about to fall, and then it comes back.

### 23. Splitting Apart

*䷖ 剝 Bō. Mountain above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚋ ⚋ ⚊.*

A mountain eroded by the ground beneath it. Five yin lines press up against a single yang line at the top, and the structure is wearing away from below. Resist the urge to force a fight you cannot win. The judgement says it does not further one to move forward, and the counsel is to hold still, protect what is essential, and let go of what is already falling.

**Shadow side.** Denial that keeps you clinging to the falling structure, or despair that gives away what could be saved. **Ask yourself:** What is already coming apart, and what is the one essential thing I must protect?

### 24. Return

*䷗ 復 Fù. Earth above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚋ ⚋ ⚋.*

Thunder deep within the earth: the first stirring of spring. After a long dark stretch the light returns, with a single yang line re-entering at the bottom. Small beginnings are signs of a real turn, and the way back is open. Nothing needs forcing, since the cycle itself carries you. The counsel is to gently resume what matters and let the new energy grow at its own pace.

**Shadow side.** Overconfidence about the return, the rush to full speed, or insisting that things return exactly as they were. **Ask yourself:** What small new light is stirring in my life, and how can I tend it without forcing it?

## Pair 13: Innocence and The Taming Power of the Great

An inverted pair: natural spontaneity, then stored power.

### 25. Innocence

*䷘ 無妄 Wú Wàng. Heaven above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚊ ⚊ ⚊.*

Thunder rolling beneath the sky, as natural as weather. Act from an honest, unscheming heart. The judgement promises supreme success from being true, and warns that schemes which depart from your nature backfire. The counsel is to be sincere, drop hidden motives and trust the straightforward path. The line texts add a realistic note: innocence is no guarantee that outside events will be kind.

**Shadow side.** Naivety, or using spontaneity as an excuse for carelessness. **Ask yourself:** Where am I calculating, and what would I do if I trusted my honest impulse?

### 26. The Taming Power of the Great

*䷙ 大畜 Dà Chù. Mountain above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚋ ⚋ ⚊.*

Heaven held inside a mountain: a treasury of potential. Great power is being held, studied and stored, and restraint now builds lasting strength. The hexagram is about learning from the past and nourishing yourself well. Persistence brings reward, and it is good to take on large undertakings, since the stored energy can be released at the right moment. The counsel is to build your reserves and wait before releasing your force.

**Shadow side.** Hoarding, endless preparation that never becomes action, and mistaking storage for achievement. **Ask yourself:** What am I building up, and what is it for?

## Pair 14: Nourishment and Preponderance of the Great

Two hexagrams that are their own inversions, paired by their line-by-line opposites: the open mouth and the sagging beam.

### 27. Nourishment

*䷚ 頤 Yí. Mountain above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚋ ⚋ ⚊.*

A mountain above thunder: an open mouth with the jaws at rest. Solid lines at top and bottom frame four broken lines between them, which is the picture of a mouth. The hexagram asks you to pay attention to what you take in and what you give out, in food, words and ideas. The judgement advises watching what you nourish yourself and others with, and choosing what is wholesome. The counsel is to be moderate and mindful about your words and habits.

**Shadow side.** Overindulgence or deprivation, a diet of unwholesome information, and speech that feeds no one. **Ask yourself:** What am I feeding myself, and what am I feeding the people around me?

### 28. Preponderance of the Great

*䷛ 大過 Dà Guò. Lake above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚊ ⚊ ⚋.*

A lake rising over the trees: excess pressing on the structure. Four solid lines in the middle are weighted heavily, with weak lines at either end, which is the picture of a ridgepole sagging under too much weight. Exceptional measures are needed. It is time to act, but with resolve and a clear way out, and the counsel is to reinforce the foundations and to act boldly without losing your nerve.

**Shadow side.** Panic, or denial that carries on as if the beam were not sagging. Also the temptation to heroics when a calm retreat would do. **Ask yourself:** Where is the load too heavy, and what support or exit do I need?

## Pair 15: The Abysmal (Water) and The Clinging (Fire)

The last pair of the Upper Canon, and the opposite poles of the two doubled trigrams.

### 29. The Abysmal (Water)

*䷜ 坎 Kǎn. Water above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚋ ⚊ ⚋.*

Water upon water: a stream running through a gorge. These are repeated trials, a pit within a pit. Water keeps flowing even through the pit, and so can you. The judgement speaks of sincerity, of a true heart at the centre of danger, and the counsel is to stay honest and flexible. Danger is crossed one step at a time, and fear should not be allowed to talk you into stopping.

**Shadow side.** Becoming used to the pit, or letting fear harden you into bitterness or evasion. **Ask yourself:** What helps me to keep my own nature while I flow through this hard place?

### 30. The Clinging (Fire)

*䷝ 離 Lí. Fire above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚊ ⚋ ⚊.*

Fire upon fire: two flames lighting each other. Light depends on what it clings to, since brightness needs something worth tending. The judgement says persistence brings success and speaks of caring for the flame. The counsel is to nourish what gives you clarity and to keep yourself gentle and receptive, while being mindful of what you attach to.

**Shadow side.** Dependence, and the way a bright flame can burn out the one who feeds it. **Ask yourself:** What gives me light, and what am I clinging to in order to keep it?

## Pair 16: Influence and Duration

With these two the Lower Canon begins. Traditionally they are the hexagrams of courtship and marriage, which is the Xugua's reason for placing them here, at the start of the half devoted to human relationships. They are an inverted pair: the spark of attraction, and the staying power that follows.

### 31. Influence

*䷞ 咸 Xián. Lake above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚊ ⚊ ⚋.*

A lake on top of a mountain: depth and stillness responding to each other. This is mutual attraction and sensitivity, and the hexagram teaches that real influence comes from an open, receptive heart. In the usual reading, the line texts move up the body, from the big toe through the calves and thighs, past the heart, to the back of the neck, the jaws and the tongue, which is a map of how impulse climbs from small movements to speech. The judgement counsels receptivity, not manipulation, and taking a partner to heart with sincerity. The counsel is to stay open and attentive, and to let connection form without pressure.

**Shadow side.** Manipulation, infatuation, and reacting to every passing impulse as if it were a command. **Ask yourself:** Where am I trying to influence by pressure when I could be open and listening?

### 32. Duration

*䷟ 恆 Héng. Thunder above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚊ ⚋ ⚋.*

Thunder and wind: forces that support each other over time. What lasts is built on steady principles and constant renewal, not on rigidity. The judgement says persistence brings success, and adds that it is good to have somewhere to go. The counsel is to commit to what is worth keeping, and to keep it alive by renewing it, since the way of reaching your aim must adapt even when the aim holds steady.

**Shadow side.** Rigid habit that has outlived its meaning, or staying in something dead because it is familiar. **Ask yourself:** What is worth keeping in my life, and how can I renew it so it stays alive?

## Practice

1. **Pair of the week.** Choose one pair from this lesson that connects to something happening in your life. Over a week, carry both hexagrams with you and notice which of them shows up, and what moves you from one to the other.
2. **Draw the cycle.** Hexagrams 23 and 24 are about decline and return. On a page, draw the lines of each (Splitting Apart: five broken lines and one solid line at the top; Return: five broken lines with a solid line at the bottom) and trace how a single line moves from one to the other. Then write about a time when you saw a return in the middle of a loss.
3. **Water and Fire.** Hexagrams 29 and 30 are the opposites of the Upper Canon's close. Spend ten minutes with each. Write about how it feels in the body to be in Water, and how it feels to be in Fire, and where in your life each is active.
4. **Biting Through and the unsaid.** Think of a conversation you have been avoiding. Write what Hexagram 21 would counsel: what needs to be said, how clearly, and how to be firm without being harsh.

## Reflection

- Of the sixteen hexagrams here, which one most closely names what you are going through now, and which one names what you are avoiding?
- Where in your life are you "following" without examining whom you follow, and where are you tending a "spoiled" inheritance?
- What is something you are currently nourishing, and is it worth nourishing?
`,
  },
  {
    title: "The Hexagrams, Part Three: 33 to 48",
    slug: "hexagrams-33-to-48",
    description:
      "From Retreat to The Well: the human half of the book, with withdrawal and force, family and opposition, obstruction and release, decrease and increase.",
    duration_minutes: 55,
    content: `## The human half of the book

This lesson covers Hexagrams 33 to 48, the middle of the Lower Canon. Traditionally this half of the book turns to human relationships and affairs: how people withdraw and advance, come together and fall apart, give and receive, struggle and recover. You will find here some of the most useful hexagrams for everyday life: Retreat, Obstruction, Deliverance, Decrease, Increase, and the great image of The Well.

The format is the same: the structure, then the situation and counsel, then the shadow side and a question. If you have been practising with a hexagram a day, continue with the next sixteen.

## Pair 17: Retreat and The Power of the Great

An inverted pair: strategic withdrawal, and strength at full force.

### 33. Retreat

*䷠ 遯 Dùn. Heaven above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚊ ⚊ ⚊.*

A mountain beneath the sky, which keeps receding as the mountain is approached. Two broken lines are rising from below, and the shade is gaining on the light. A wise retreat is a strategic move, not a defeat, and the counsel is to step back before the pressure peaks, withdrawing in good order and keeping your integrity. The judgement promises success in small matters. Decline to engage with what cannot be changed, and conserve your strength.

**Shadow side.** Running away, sulking withdrawal, or the opposite error of refusing to retreat when staying only costs more. **Ask yourself:** What can I not change here, and how could I step back with dignity?

### 34. The Power of the Great

*䷡ 大壯 Dà Zhuàng. Thunder above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚊ ⚋ ⚋.*

Thunder above the sky: energy at full force. Four solid lines rise from the bottom, and strength is high and visible. The hexagram says persistence brings reward, but power that is not governed by right conduct turns on itself. A line text pictures a ram butting its horns into a hedge and getting caught. The counsel is to act forcefully only when it serves what is right, and to avoid bluster.

**Shadow side.** Bluster, using strength simply because you have it, and overreach. **Ask yourself:** Where is my strength at its peak right now, and what is it being used for?

## Pair 18: Progress and Darkening of the Light

An inverted pair: the sunrise and the sunset.

### 35. Progress

*䷢ 晉 Jìn. Fire above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚊ ⚋ ⚊.*

The sun rises over the earth: light spreading. Visible progress and favour are coming your way, and gifts and recognition come naturally to someone who serves openly and honestly. The hexagram counsels confidence in advancing and letting your integrity be seen.

**Shadow side.** Vanity, hunger for recognition, and the way ambition can curdle a good rise. **Ask yourself:** How can I let my work be seen without grasping for the credit?

### 36. Darkening of the Light

*䷣ 明夷 Míng Yí. Earth above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚋ ⚋ ⚋.*

The sun sinking beneath the earth. The light is hidden for now, and the hexagram is about how to live through a dark time without being extinguished by it. The judgement advises keeping to your principles quietly, being careful and outwardly modest. The counsel is to protect your inner flame, avoid drawing hostile attention, keep your own counsel, and not let the dark change you.

**Shadow side.** Bitterness, losing your integrity to survive, or the opposite error of flaunting your light in a place where it will be punished. **Ask yourself:** What inner light do I need to protect, and how can I be outwardly careful while keeping it burning?

## Pair 19: The Family and Opposition

An inverted pair: the warm hearth and the divided household.

### 37. The Family

*䷤ 家人 Jiā Rén. Wind above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚋ ⚊ ⚊.*

Wind rising from fire: warmth spreading outward from the hearth. A healthy home or team depends on clear roles, mutual respect and warmth, and the judgement says that good order begins with oneself, so your words should carry weight and your conduct be steady. The counsel is to tend to your closest relationships and to speak and act consistently.

**Shadow side.** Rigid roles, control mistaken for care, and a household that runs on unspoken rules. **Ask yourself:** Do my words and my actions match, at home and in the groups where I belong?

### 38. Opposition

*䷥ 睽 Kuí. Fire above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚊ ⚋ ⚊.*

Fire flaring up and lake flowing down: opposite movements. Things pull in different directions, and large goals are hard now, but modest cooperation is still possible. The counsel is to appreciate differences, focus on small shared aims, stay tolerant, seek common ground in little things and not to escalate. Many readers find in this hexagram a reminder that disagreement is not the same as enmity.

**Shadow side.** Contempt, and treating every difference as a threat. **Ask yourself:** What could I appreciate in the person or position I most disagree with?

## Pair 20: Obstruction and Deliverance

An inverted pair, and a favourite for ordinary hard times: the barrier, then the release.

### 39. Obstruction

*䷦ 蹇 Jiǎn. Water above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚋ ⚊ ⚋.*

Water pooled in front of a mountain: the way is blocked. A hard barrier lies ahead, and the hexagram says to turn inward, rethink your approach and ask for support. The judgement advises not pressing forward blindly but looking inward and seeking a wise guide. The counsel is to step back, learn from the difficulty and gather good company.

**Shadow side.** Blaming others, pushing on blindly, or retreating into isolation. **Ask yourself:** What is this obstacle teaching me about my approach, and who could I ask for help?

### 40. Deliverance

*䷧ 解 Xiè. Thunder above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚊ ⚋ ⚋.*

Thunder and rain: the storm releasing the pressure. The tension breaks like a storm clearing the air. Relief arrives, and the judgement advises doing what must be done soon, then returning to ordinary life. The counsel is to move on swiftly, resolve what remains, forgive what you can and not linger in the past.

**Shadow side.** Lingering in the aftermath, or reopening what has been settled. **Ask yourself:** What grudge, burden or worry can I now put down?

## Pair 21: Decrease and Increase

An inverted pair, and one of the book's best teaching pairs: giving up and gaining.

### 41. Decrease

*䷨ 損 Sǔn. Mountain above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚋ ⚋ ⚊.*

A mountain above a lake: the low is lessened to feed the high. Giving something up now frees something better, and simplicity is its own kind of wealth. The judgement says that sincerity makes even a modest offering enough. The counsel is to trim excess, keep what matters and offer with an honest heart. It is a hexagram about letting go without martyrdom.

**Shadow side.** Sacrifice that resents itself, stinginess dressed as simplicity, and cutting what you should have kept. **Ask yourself:** What can I let go of, so that what matters has room?

### 42. Increase

*䷩ 益 Yì. Wind above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚋ ⚊ ⚊.*

Wind and thunder strengthening each other. Favourable winds support improvement, and this is a good time to take on important undertakings and to correct your own faults. The counsel is to put your good fortune to work for the wider good and keep improving. Increase is not only about gain. It is about benefit that flows outward.

**Shadow side.** Complacency, or using a good season only for yourself. **Ask yourself:** How can I use this good fortune to benefit others, and which of my own faults is it a chance to mend?

## Pair 22: Breakthrough and Coming to Meet

An inverted pair: five solid lines pressing out the last broken one, and a single broken line slipping in beneath five solid ones.

### 43. Breakthrough

*䷪ 夬 Guài. Lake above Heaven. Lines from the bottom: ⚊ ⚊ ⚊ ⚊ ⚊ ⚋.*

A lake gathered above the sky, ready to burst through. Five solid lines push against a last broken line at the top, and this is a decisive moment when something must be named and settled openly. The judgement advises announcing the matter honestly and staying watchful, and resolving it without needless cruelty. The counsel is to speak plainly, act with resolve and guard against your own anger.

**Shadow side.** Harshness and impulsive denunciation, or avoiding the necessary confrontation until it is worse. **Ask yourself:** What must I name openly, and how can I do it without cruelty?

### 44. Coming to Meet

*䷫ 姤 Gòu. Heaven above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚊ ⚊ ⚊.*

Wind moving beneath the sky: a sudden meeting. A single broken line enters at the bottom beneath five solid ones. An unexpected encounter has appeared, and the hexagram says to be careful about what you welcome, because small things grow. The judgement advises not taking the first impulse at face value, and looking closely at who or what has arrived. The counsel is to stay discerning and to set clear boundaries early.

**Shadow side.** Welcoming everything without discernment, or shutting out everything out of suspicion. **Ask yourself:** What has recently arrived in my life, and what will it grow into if I let it?

## Pair 23: Gathering Together and Pushing Upward

An inverted pair: people assembling, and a steady climb.

### 45. Gathering Together

*䷬ 萃 Cuì. Lake above Earth. Lines from the bottom: ⚋ ⚋ ⚋ ⚊ ⚊ ⚋.*

A lake resting on the earth: waters collecting. People gather around shared reverence and purpose, and a strong centre holds the group. The judgement says it is good to organise, to make offerings and to have a worthy leader. The counsel is to come together with clear aims and to guard against complacency, since large gatherings need preparation for the unexpected.

**Shadow side.** Crowd feeling, groupthink, and gathering around something unworthy. **Ask yourself:** What brings people together here, and is it worth gathering around?

### 46. Pushing Upward

*䷭ 升 Shēng. Earth above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚋ ⚋ ⚋.*

Wood growing within the earth: slow, sure ascent. Like a plant rising through soil, advancement comes through small, continuous effort. The judgement promises supreme success, and advises seeking help from the right person and continuing without hesitation. The counsel is to keep climbing at a steady pace and to meet influential people with sincerity.

**Shadow side.** Impatience with slow growth, or the blind ascent of someone who keeps climbing without asking what for. **Ask yourself:** What is the next small step in my climb, and am I taking it?

## Pair 24: Oppression and The Well

An inverted pair: when the resources dry up, and the source that never does.

### 47. Oppression

*䷮ 困 Kùn. Lake above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚊ ⚊ ⚋.*

A lake drained of its water. Resources run dry, and words are not believed. Inner strength matters more than argument. The judgement advises perseverance with composure, since integrity will carry you where speech cannot. The counsel is to conserve your energy, keep your faith and not to waste breath on defending yourself.

**Shadow side.** Bitterness, collapse, or an effort to argue your way out when quiet endurance would serve. **Ask yourself:** What sustains me when nothing external does?

### 48. The Well

*䷯ 井 Jǐng. Water above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚋ ⚊ ⚋.*

Water drawn up by wood: a bucket reaching the deep source. The well serves everyone and never runs dry, but it must be kept clean and used. The judgement says towns may change but the well remains, and warns against letting the rope fall short of the water. A line text pictures a well that has been cleared but no one drinks from it. The counsel is to draw on deeper sources, to maintain what you share and to finish the work.

**Shadow side.** Neglect of what sustains you, or deep gifts that no one is allowed to draw upon, including by you. **Ask yourself:** What deep resource do I have that I am not drawing on, or not sharing?

## Practice

1. **Matching the season.** For each of these life situations, choose the hexagram in this lesson that best fits it and explain why: a job you must leave with grace; a conflict that has finally ended; a project that is drifting; a friend who suddenly arrives; a period of scarcity.
2. **Decrease and Increase ledger.** For a week, keep two lists. Under Decrease, write what you chose to give up or let go. Under Increase, write what you received or learned. At the end, look for the link between them.
3. **The hearth check.** Using Hexagram 37, write a short inventory of your household or team. Where are the roles clear? Where are they tangled? Where do your words and actions not match?
4. **Read The Well.** Read Hexagram 48 in two translations. Write a paragraph on what the image of the well means to you, and name a "well" in your own life.

## Reflection

- Which of these sixteen situations do you most often handle badly, and what would a better stance look like?
- Where in your life are you at "Obstruction" and where at "Deliverance"?
- What would it take for you to treat a retreat as a strategy, not a defeat?
`,
  },
  {
    title: "The Hexagrams, Part Four: 49 to 64",
    slug: "hexagrams-49-to-64",
    description:
      "From Revolution to Before Completion: transformation, movement and stillness, gentle influence, limits, sincerity and the careful finishing of a task.",
    duration_minutes: 55,
    content: `## The last sixteen

This lesson completes the sixty-four. Hexagrams 49 to 64 close the Lower Canon, and they have a distinctive character. They include the great hexagrams of transformation (Revolution and The Cauldron), the pure trigram figures for Thunder, Mountain, Wind and Lake, and a long run of hexagrams about gentle influence, boundaries, sincerity and the careful finishing of a task. The book ends with a completed hexagram followed by an unfinished one.

As before, each entry gives the structure, the situation and counsel, then the shadow side and a question. When you finish this lesson, you will have met every hexagram once. The next lessons teach you to use them.

## Pair 25: Revolution and The Cauldron

An inverted pair. A tradition in the Ten Wings contrasts them: the one casts out the old, the other establishes the new.

### 49. Revolution

*䷰ 革 Gé. Lake above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚊ ⚊ ⚋.*

Fire inside the lake: two forces that cannot coexist for long. An old order has run its course, and change succeeds when it has the people's trust. The hexagram's judgement says transformation works after the right moment, and only if it is fair and clear. A pair of line texts compare great change to the bold, visible markings of the tiger and the leopard. The counsel is to prepare the ground, explain your reasons, and change what must change.

**Shadow side.** Change for its own sake, impatience that mistakes disruption for progress, or clinging to what has already ended. **Ask yourself:** What has run its course, and have I earned the trust the change requires?

### 50. The Cauldron

*䷱ 鼎 Dǐng. Fire above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚊ ⚋ ⚊.*

Fire over wood: a pot on the flame. The cauldron is a vessel of transformation, where raw materials turn into something nourishing and valuable. The judgement promises great good fortune, and the counsel is to tend the fire and serve what you have prepared to those who deserve it. One line text speaks of overturning the cauldron to clear out the old, another of a broken leg spilling the food, a warning against taking on more than your support can carry.

**Shadow side.** Pretension, and offering more than you have prepared. **Ask yourself:** What raw material in my life is ready to be refined, and who will it feed?

## Pair 26: The Arousing (Thunder) and Keeping Still (Mountain)

An inverted pair: movement and stillness, shock and calm.

### 51. The Arousing (Thunder)

*䷲ 震 Zhèn. Thunder above Thunder. Lines from the bottom: ⚊ ⚋ ⚋ ⚊ ⚋ ⚋.*

Thunder upon thunder: a rolling roar. A sudden jolt wakes you up. After the first fright, steadiness returns and laughter follows, and the one who stays calm walks on unharmed. A well-known image in the text is that of someone who does not drop the sacrificial ladle even when the thunder crashes. The counsel is not to be paralysed by surprise but to use it to examine your conduct, and carry on.

**Shadow side.** Panic, or the numbness that follows shock and refuses to learn from it. **Ask yourself:** What has recently jolted me awake, and what does it show me about how I have been living?

### 52. Keeping Still (Mountain)

*䷳ 艮 Gèn. Mountain above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚋ ⚋ ⚊.*

Mountain upon mountain: two peaks in stillness. Stop at the right moment. Calm the mind first, and action will follow clearly. The line texts follow the body, from the toes and calves up through the waist and trunk to the jaw, which makes this a hexagram about stillness as a physical practice as well as a mental one. The counsel is to rest where rest is due and move when it is time, and not to be pulled by every impulse.

**Shadow side.** Stuckness, rigidity, and avoidance dressed as calm. **Ask yourself:** Where do I need to stop, and where am I using stillness to avoid something?

## Pair 27: Development and The Marrying Maiden

An inverted pair: gradual growth, and the haste that comes before the foundation.

### 53. Development

*䷴ 漸 Jiàn. Wind above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚋ ⚊ ⚊.*

A tree growing on a mountain, rooted and unhurried. Slow, step-by-step growth brings lasting results, and the judgement speaks of the gradual progress of a bride's careful journey to her new home, in the old marriage customs. The line texts follow a wild goose that moves by stages from the shore to the rock, from the plain to a tree, then to a hill and the heights. The counsel is to take each step in its proper order and be patient with the process.

**Shadow side.** Dawdling, or its opposite: trying to skip a step and wondering why the structure fails. **Ask yourself:** Which step am I trying to skip?

### 54. The Marrying Maiden

*䷵ 歸妹 Guī Mèi. Thunder above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚊ ⚋ ⚋.*

Thunder over the lake: excitement moving faster than structure. The traditional setting is a marriage in which a young woman joins a household in a subordinate position. The modern analogues are many: joining an organisation, a relationship or a project in a role that is not clearly defined. A relationship or move undertaken without a firm foundation is the situation here, and the counsel is to slow down, check your role and motives, clarify expectations and avoid acting from impulse alone.

**Shadow side.** Rushing into arrangements, or staying in a subordinate position out of habit. **Ask yourself:** What am I entering, in what role, and what exactly has been agreed?

## Pair 28: Abundance and The Wanderer

An inverted pair: the full noon, and the long road.

### 55. Abundance

*䷶ 豐 Fēng. Thunder above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚊ ⚋ ⚋.*

Thunder and lightning together: brilliance and force. This is a high point of clarity and plenty. Enjoy it fully, knowing the day will move on. The judgement suggests being like the midday sun, acting decisively and not worrying about the afternoon. The counsel is to use this peak well, to share what you have and to stay generous.

**Shadow side.** Grasping at the peak, and fear that spoils what could be enjoyed. **Ask yourself:** How can I use this fullness well, and with whom can I share it?

### 56. The Wanderer

*䷷ 旅 Lǚ. Fire above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚊ ⚋ ⚊.*

Fire on a mountain, moving on from place to place. You are a stranger in unfamiliar territory, and you need to be modest, careful and clear about your needs. The judgement says small success comes from caution. A line near the top pictures an arrogant traveller whose nest is burned. The counsel is to keep a low profile, treat others with courtesy, travel light, stay alert and be gracious to those who host you.

**Shadow side.** Rootlessness used as an excuse, or arrogance in a new place. **Ask yourself:** Where am I a stranger right now, and what would make me a good guest?

## Pair 29: The Gentle (Wind) and The Joyous (Lake)

An inverted pair: persuasion and delight.

### 57. The Gentle (Wind)

*䷸ 巽 Xùn. Wind above Wind. Lines from the bottom: ⚋ ⚊ ⚊ ⚋ ⚊ ⚊.*

Wind following wind: steady, gradual pressure. Gentle, repeated influence works its way into everything, like wind through a house. The judgement promises small success and advises having a clear direction and consulting someone wise. The counsel is to be consistent and tactful, and to let your influence build slowly.

**Shadow side.** Indecision, being swayed by whoever spoke last, and passive influence that never says what it wants. **Ask yourself:** Where could gentle persistence achieve what force cannot?

### 58. The Joyous (Lake)

*䷹ 兌 Duì. Lake above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚊ ⚊ ⚋.*

Two lakes side by side, feeding each other. This is shared pleasure and friendly conversation, and joy is strongest when it is genuine and mutual. The judgement promises success from open, honest delight, and warns against flattery and empty pleasing. The counsel is to enjoy good company and to keep your cheer rooted in sincerity.

**Shadow side.** Flattery, people-pleasing, and pleasure used to avoid something. **Ask yourself:** What brings me genuine joy that I can share?

## Pair 30: Dispersion and Limitation

An inverted pair: loosening and containing.

### 59. Dispersion

*䷺ 渙 Huàn. Wind above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚋ ⚊ ⚊.*

Wind moving over the water, breaking up the ice. Rigid tensions loosen and dissolve, and what had hardened between people softens. The judgement advises returning to shared purpose, and dissolving barriers through ritual, kindness or common work. The counsel is to let go of stubborn positions and restore a sense of community.

**Shadow side.** Dissolving too much: scattering your energy, or losing the structure that gave you shape. **Ask yourself:** What has hardened in my life that I could allow to thaw?

### 60. Limitation

*䷻ 節 Jié. Water above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚋ ⚊ ⚋.*

Water inside a lake's banks: contained and useful. Healthy limits give shape to freedom, and the hexagram counsels being moderate without becoming harsh. The judgement says restraint succeeds when it is reasonable, and that over-strict limits become painful. The counsel is to set boundaries that serve you, and to adjust them when they stop helping.

**Shadow side.** Rigid austerity, or a life with no limits at all. **Ask yourself:** What boundary would give my energy a useful shape, and which of my current limits has stopped serving me?

## Pair 31: Inner Truth and Preponderance of the Small

Two hexagrams that look the same upside down, so they are paired by their line-by-line opposites: the open heart and the careful, modest step.

### 61. Inner Truth

*䷼ 中孚 Zhōng Fú. Wind above Lake. Lines from the bottom: ⚊ ⚊ ⚋ ⚋ ⚊ ⚊.*

Wind over a lake: it moves the surface because the water is open. Real trust rises from an honest, empty-of-pride centre, and the two broken lines in the middle of the hexagram are the picture of that hollow openness. The judgement says that even the unlikeliest creatures respond to genuine sincerity, and that it is a good time for important crossings. A well-loved line text describes a crane calling in the shade, and its young answering. The counsel is to speak and act from an uncalculating heart and to remain steadfast.

**Shadow side.** Sincerity as stubbornness, or a "truth" so private that it cannot be shared. **Ask yourself:** Where could I act from an uncalculating heart?

### 62. Preponderance of the Small

*䷽ 小過 Xiǎo Guò. Thunder above Mountain. Lines from the bottom: ⚋ ⚋ ⚊ ⚊ ⚋ ⚋.*

Thunder on the mountain: the sound is muffled by the height. Attend to everyday details. Small, careful actions are right and grand ambitions are not. The judgement says that birds that fly too high fall, while those that stay low are safe. The counsel is to be modest and conscientious, and to keep to ordinary, achievable tasks.

**Shadow side.** Smallness as fear, or fussy attention to details that avoids the real question. **Ask yourself:** Which small, ordinary task would be the best use of me this week?

## Pair 32: After Completion and Before Completion

The last pair, and the closing of the book. Every line of After Completion is in its proper place, and every line of Before Completion is out of place.

### 63. After Completion

*䷾ 既濟 Jì Jì. Water above Fire. Lines from the bottom: ⚊ ⚋ ⚊ ⚋ ⚊ ⚋.*

Water over fire: the pot at the perfect boil. Everything is in its place, and this is the time to guard what has been achieved. The judgement says that beginning is good, and that neglect after completion invites disorder. The counsel is to stay attentive and not to coast, and to keep maintaining what you have built.

**Shadow side.** Complacency, or an anxious over-control that cannot enjoy what is finished. **Ask yourself:** What needs maintaining now that the main work is done?

### 64. Before Completion

*䷿ 未濟 Wèi Jì. Fire above Water. Lines from the bottom: ⚋ ⚊ ⚋ ⚊ ⚋ ⚊.*

Fire over water: two forces that have not yet joined, since the flame rises and the water sinks. The task is nearly done but not yet finished, and the last stretch needs the most care. The judgement offers the image of a fox nearly across the stream, who can still fall in if it is careless, and who must keep its tail dry. The counsel is to pace yourself, check your footing and see the work through with attention. Every line is out of place, which is why the hexagram is so full of possibility.

**Shadow side.** Carelessness at the finish, or a perfectionism that never crosses. **Ask yourself:** What is the last stretch of the task before me, and how will I give it my full attention?

## Practice

1. **The whole book on a page.** Write the sixty-four names in order, in pairs, on a single large sheet. Mark the Upper and Lower Canons, the eight pure trigram hexagrams, and the four opposite pairs. Keep it where you can see it.
2. **Pairs review.** Choose four pairs from the four hexagram lessons. Without looking, write the one-sentence core of each hexagram, then check.
3. **Seasons of the year.** Sort the sixty-four into four piles for the seasons (beginnings, growth, harvest and decline, winter and withdrawal). It is a subjective exercise, and there are no wrong answers, but you will learn a lot from the ones that will not sort.
4. **Revolution and Cauldron.** Think of a major change you have made or are considering. Write what Revolution would say about what has to end, and what The Cauldron would say about what you want to cook in its place.
5. **A closing hexagram.** Hexagram 64 ends the book unfinished. Write a paragraph on how this closing image applies to your own life or to this course.

## Reflection

- Which hexagram in the whole sixty-four do you most want to understand better, and why?
- Which one makes you most uncomfortable? What does your discomfort suggest?
- Having met all sixty-four, which two would you choose as an image of who you hope to become in the next year?
`,
  },
  {
    title: "Nuclear Hexagrams, Advanced Views and Working with the Text",
    slug: "nuclear-hexagrams-and-working-with-the-text",
    description:
      "Optional extra views (nuclear, opposite, inverted and the calendar hexagrams), plus how to choose and compare translations, use commentary, and build your own understanding.",
    duration_minutes: 40,
    content: `## Beyond the basics

By now you can cast, build and read a hexagram, with its changing lines and its relating hexagram, and you have met all sixty-four. This lesson adds two things. The first is a small set of **optional advanced techniques** that give you extra angles of view on a reading: nuclear hexagrams, complementary hexagrams, and the calendar of waxing and waning hexagrams. The second, and more important, is how to **work with the text itself**: how to choose and compare translations, how to use a translation's commentary without being captured by it, and how to build your own understanding over time.

Treat the first half as a toolbox. You do not need any of it to read well, and many experienced readers use none of it. But when a reading feels flat, one of these views can open a door.

## The nuclear hexagram

The **nuclear hexagram** (sometimes called the interlocking or mutual hexagram) is built from the *inside* of a hexagram. It is an old technique, used by commentators for many centuries. The idea is that the middle four lines contain a hidden core, which sometimes shows an undercurrent that the surface does not.

To find it:

1. Number the lines of your hexagram from 1 (bottom) to 6 (top).
2. The **lower nuclear trigram** is made of lines 2, 3 and 4.
3. The **upper nuclear trigram** is made of lines 3, 4 and 5.
4. Put these together, upper above lower, and look up the hexagram.

Lines 3 and 4 are used twice, which is why the trigrams "interlock". Lines 1 and 6, the outermost lines, drop out. They are the beginning and the end. The nuclear hexagram concerns the middle.

**Worked example: Biting Through (21).** The lines from the bottom are ⚊ ⚋ ⚋ ⚊ ⚋ ⚊. Lines 2, 3, 4 are ⚋ ⚋ ⚊, which is Mountain. Lines 3, 4, 5 are ⚋ ⚊ ⚋, which is Water. Water above Mountain is Hexagram 39, **Obstruction**. So the situation, which is on the surface about biting through an obstruction, has at its core a real Obstruction. The nuclear hexagram suggests that the difficulty is more than a surface matter and that you may need to turn inward and rethink your approach, as Obstruction advises.

**A few more, to check against your own working:**

- Peace (11) has the nuclear hexagram The Marrying Maiden (54): a peaceful season with an undertone of eagerness and impulse.
- Standstill (12) has Development (53): within a blocked time, a slow growth is possible.
- After Completion (63) and Before Completion (64) are each other's nuclear hexagram: the core of the finished is the unfinished, and the other way round.
- The Creative (1) and The Receptive (2) are their own nuclear hexagrams, and they are the only two hexagrams that are.

How to use it: read the nuclear hexagram as **the hidden dynamic** or **what is going on underneath**. Ask, "What does this suggest about the undercurrent?" Do not give it more weight than the primary hexagram, and do not use it as a verdict.

## The opposite (complementary) hexagram

The **opposite hexagram** is made by flipping every line: solid to broken, broken to solid. It is the line-by-line mirror, and in four cases (The Creative and The Receptive, Nourishment and Preponderance of the Great, The Abysmal and The Clinging, Inner Truth and Preponderance of the Small) it is also the traditional pair partner.

Read the opposite as **what is not present, or what could balance the situation**. If you draw The Abysmal (Water), whose complement is The Clinging (Fire), the question becomes: where is the clarity, the light, the thing to cling to, while I am in the depths? For some pairs, such as Peace and Standstill, the opposite and the inversion happen to be the same figure. For most hexagrams they are different: the opposite of Biting Through (21) is The Well (48), while its inversion is Grace (22). Read as a pair, Biting Through and The Well might ask what a clean, decisive act has to do with a deep and shared resource.

This view is more speculative than the others and is largely a modern habit. Use it when you want to ask what balance is missing.

## The inverted hexagram, again

From Lesson 9: turn the hexagram upside down. Use it as **the view from the other side**: the other person's standpoint, or the same situation read in reverse. This is probably the most useful of the extra views, and it is easy to do.

## The calendar of waxing and waning hexagrams

A scheme from the Han period assigns twelve hexagrams to the twelve months of the year, tracing the rise and fall of yang. Looking at the lines, you can see the picture:

- **Rising yang:** Return (24) has one solid line at the bottom. Approach (19) has two. Peace (11) has three. The Power of the Great (34) has four. Breakthrough (43) has five. And The Creative (1) has six: full yang, the summer height.
- **Rising yin:** Coming to Meet (44) has one broken line entering at the bottom. Retreat (33) has two. Standstill (12) has three. Contemplation (20) has four. Splitting Apart (23) has five. The Receptive (2) has six: full yin, the winter depth.

Then the cycle begins again with Return. You can see here, line by line, why Peace is followed by Standstill in the sequence, and why Splitting Apart opens into Return. Use this series as a **clock**: if your reading is one of these twelve, ask where in the cycle you are, and what is rising or falling. The scheme is traditional and was used for calendrical purposes, so treat the monthly associations as part of that tradition and not as a claim about your life.

## When to use these tools

A sensible rule: **first read the hexagram as it is, then add one extra view at most.** Cast, read the primary and the changing lines, form your own sentence. Then, if something feels unresolved, add the nuclear or inverse hexagram and see if it adds. If you pile on all five views, you will confuse yourself.

## Working with the text: choosing translations

Almost everyone reads the I Ching in translation, so the choice of translations matters more than most beginners expect. The same line can read as a plain statement in one version and as an elaborate poem in another. Here are the kinds of translation you will meet.

- **Scholarly, literal translations.** These try to render the ancient Chinese as closely as the translator can, often with notes on uncertain words. James Legge's 1882 version is an early example and is in the public domain, so it can be found free online. Modern scholarly versions, such as those by Richard Rutt, or by Edward Shaughnessy, whose translation is based on the Mawangdui manuscript, give you a sense of how much the original text can be contested. These are not always easy to read, but they keep you close to the source.
- **The Wilhelm/Baynes translation.** Richard Wilhelm's German version, translated into English by Cary F. Baynes (1950), is the most widely read in English. It is notable for its rich commentary, which draws heavily on the Chinese commentarial tradition (including the Ten Wings) and on Wilhelm's own understanding, and for Jung's foreword. It is a work of interpretation as well as translation, and its language has shaped how English readers imagine the book.
- **Plain-language and modern versions.** There are many, written for readers who want accessible modern English. They vary enormously in quality and in how much they add to the original.

A good approach: **own two or three.** Use one scholarly version, one with a strong commentary, and perhaps one plain-language version, and read them side by side.

## Using a translation's commentary well

A translation usually has several layers, and it is important to know which one you are reading.

1. **The translated text:** the name, the judgement, the image and the line texts. This is the translator's rendering of the ancient words.
2. **The commentary:** explanation, often drawing on the Ten Wings and later commentators, plus the translator's own views. This is *interpretation*, not the original text.
3. **The introduction and notes:** background, and an account of the translator's choices.

Some habits help.

- **Read the text first, the commentary second.** Form your own impression of the judgement and image before reading how someone else reads them.
- **Notice where the commentary adds.** If a commentary says something the plain text does not obviously say, mark it. You can still find it valuable, but know that it is a reading.
- **Compare.** When two translators differ on a phrase, the difference is information. It often means the Chinese is ambiguous, and the ambiguity is part of the point.
- **Do not treat any single version as the book.** Each is one person's attempt at a very old and difficult text.

A word on quoting. Modern translations are under copyright, and this course does not reproduce them. For your own study, work with your own paraphrases, with brief quotations when needed. In your journal, put into your own words what you read.

## Building your own understanding

A translation is a ladder, not a destination. Over time you want to build **your own commentary**, a body of understanding that comes from your meetings with the hexagrams in your own life. A few habits make this possible.

- **Hexagram pages.** In a notebook, give each hexagram a page as you meet it in readings. Write the name, the structure, a paragraph in your own words, the images that stand out, and a log of when it appeared and what was going on.
- **Twelve words.** For each hexagram, write a summary in twelve words or fewer. Revise it every few months.
- **Questions, not just answers.** Under each hexagram, record the question it asks of you. This is the most durable kind of knowledge.
- **Revisit.** A year later, re-read your pages. You will find some interpretations that proved apt, others that were wishful, and some surprises.

## Practice

### Nuclear drill

Work out the nuclear hexagram for each of these, then check the answers below the list.

- The Abysmal (Water), 29
- Development, 53
- Obstruction, 39

The answers: Nourishment (27); Before Completion (64); Before Completion (64).

### Exercises

1. **Compare two views.** Take a past reading. Find its nuclear hexagram and its inverted hexagram. Write a sentence for each. Does either add anything?
2. **Cycle clock.** Choose a project of yours. Decide which of the twelve calendar hexagrams best describes its stage, and why.
3. **Translation comparison.** Choose one judgement and read it in at least two translations. Write down every difference in wording, then write your own paraphrase.
4. **Start your hexagram pages.** Begin with the first three hexagrams you have met in real readings.

## Reflection

- Which extra technique appealed to you, and which seemed like clutter? What does that tell you about your own way of thinking?
- When you read two translations that disagree, what do you feel: confusion, curiosity or irritation?
- What would you like your own "commentary" on the book to look like in a year?
`,
  },
  {
    title: "Four Complete Worked Readings",
    slug: "worked-readings",
    description:
      "Four full readings with one, none, two and three changing lines, showing the casting, structure, interpretation and synthesis from question to next step.",
    duration_minutes: 45,
    content: `## Watching a reading from the inside

Rules and structures are useful, but reading is a craft, and crafts are learned by watching and doing. This lesson walks through four complete readings, each with a different pattern of changing lines: one, none, two and three. They are illustrations, not oracles: the throws were chosen to show you the method, and the interpretations are one reasonable path among several. Wherever a translation's line text is involved, I paraphrase it in my own words and you should compare the wording in your own copy.

For each reading you will see the question, the six throws, the lines, the hexagrams, a step-by-step interpretation, and a short note on what the reading does and does not say.

## The method used in each reading

1. **Write the question** and a note on your own state.
2. **Record the throws** and build the primary hexagram, the changing lines and the relating hexagram.
3. **Read the structure first:** the two trigrams, their relationship, the lone line, the centre lines.
4. **Read the text:** the primary hexagram's name and judgement, then the changing lines (using the method of Lesson 8), then the relating hexagram.
5. **Add at most one extra view** (nuclear or inverted) if it helps.
6. **Synthesise:** one paragraph in your own words, and one concrete next step.

## Reading 1: One changing line

**Question.** *How might I approach the writing I have finished but keep on holding back?*

**State.** Hopeful, but nervous about being judged.

**Throws, bottom to top:** 8, 7, 9, 8, 7, 8.

- Line 1: 8, young yin ⚋
- Line 2: 7, young yang ⚊
- Line 3: 9, old yang ⚊, **changing**
- Line 4: 8, young yin ⚋
- Line 5: 7, young yang ⚊
- Line 6: 8, young yin ⚋

Lines 1 to 3 are ⚋ ⚊ ⚊, which is **Wind** (the lower trigram). Lines 4 to 6 are ⚋ ⚊ ⚋, which is **Water** (the upper). Water above Wind is **Hexagram 48, The Well**. Flip line 3 to broken and the lower trigram becomes ⚋ ⚊ ⚋, Water. Water above Water is **Hexagram 29, The Abysmal (Water)**.

**Structure.** The image is a bucket (wood) reaching down into water. The yang lines at 2 and 5 are the central lines, strong and well placed, and the well is a shared resource that serves everyone.

**The text.** The judgement says towns may change but the well remains, and warns against letting the rope fall short of the water. With one changing line, the weight falls on line 3. In the old text this line speaks of a well that has been cleaned out, but nobody drinks from it, and this saddens the heart of the speaker. It is clear water that could be drawn, and if a wise ruler appreciated it, all would share the benefit.

**Interpretation.** The setting is a resource that is real and ready: the writing is clean water. Line 3 names the situation exactly: the work is cleared and available, and it is going unused, which saddens the writer. It also names the missing step. Water is only a well when it is drawn. The old text hints that the problem is partly about finding the right audience, one who can see what the well is worth. The relating hexagram, The Abysmal (Water), is honest about the cost: sharing is a descent into a place of exposure, a gorge with real risk. It also promises that sincerity carries you through such places and that water keeps flowing even in the pit.

**Extra view.** The inverted hexagram, Oppression (47), is the well gone dry: the feeling of being unheard and drained. It is the other side of an undrawn well.

**Synthesis and next step.** "My work is ready and waiting. What it lacks is a place where it can be drawn on. Sharing will feel exposed, and exposure is the price of being useful. I can go step by step." A reasonable action: choose one piece, ask two trusted readers for honest responses, and set a date.

**What this reading does not say.** It does not say the work will be liked, published or praised. It describes a stance and a step.

## Reading 2: No changing lines

**Question.** *What do I need to understand about setting limits on my time and energy this season?*

**State.** Overstretched, and a bit guilty about saying no.

**Throws:** 7, 7, 8, 8, 7, 8.

- Line 1: 7, young yang ⚊
- Line 2: 7, young yang ⚊
- Line 3: 8, young yin ⚋
- Line 4: 8, young yin ⚋
- Line 5: 7, young yang ⚊
- Line 6: 8, young yin ⚋

Lines 1 to 3 are ⚊ ⚊ ⚋: **Lake**. Lines 4 to 6 are ⚋ ⚊ ⚋: **Water**. Water above Lake is **Hexagram 60, Limitation**. There are no changing lines, so the whole message lies in this hexagram.

**Structure.** Water within the banks of a lake: contained, and therefore useful. Both central lines, 2 and 5, are yang, firm and moderate at the heart of each trigram. The fifth line is a yang line in the ruler's seat, in its proper place.

**The text.** The judgement says that restraint succeeds when it is reasonable, and that limits which are too strict become painful. The old line texts include a famous pair: a limitation that is *sweet*, which brings good fortune, and one that is *bitter*, which brings regret. Look up these lines in your translation, since they sum up the hexagram: a limit that you can live with and enjoy, and one that is imposed harshly.

**Interpretation.** The reading says that your instinct to set limits is sound, and that the quality of the limits matters. Without banks the water spreads and goes nowhere. With banks that are too tight it stagnates. The task is to find boundaries that give shape to your energy without squeezing the life out of it. The guilt is worth examining: is it about the limits, or about how you set them?

**Extra view.** The nuclear hexagram is Nourishment (27), and the question it asks is, *What do these limits feed?* The inverted hexagram is Dispersion (59), the scattered state you are moving away from. The pair Dispersion and Limitation tells a little story: the dissolution has been going on, and the containing is the answer.

**Synthesis and next step.** "Limits are what give my energy a shape. I will choose a few that I can honour with ease, and let go of those that merely make me tense." A concrete step: write three limits (for instance, an end time for work, a day without commitments, a maximum number of evenings out). Try them for a month and review.

**Note.** A reading with no changing lines is not a lesser one. Here the single image is sufficient.

## Reading 3: Two changing lines

**Question.** *How might I approach the growing closeness between me and a new friend?*

**State.** Warm, curious, a little afraid of rushing or getting hurt.

**Throws:** 8, 6, 7, 7, 9, 8.

- Line 1: 8, young yin ⚋
- Line 2: 6, old yin ⚋, **changing**
- Line 3: 7, young yang ⚊
- Line 4: 7, young yang ⚊
- Line 5: 9, old yang ⚊, **changing**
- Line 6: 8, young yin ⚋

Lines 1 to 3 are ⚋ ⚋ ⚊: **Mountain**. Lines 4 to 6 are ⚊ ⚊ ⚋: **Lake**. Lake above Mountain is **Hexagram 31, Influence**. Flip lines 2 and 5: the lower trigram becomes ⚋ ⚊ ⚊, **Wind**, and the upper becomes ⚊ ⚋ ⚋, **Thunder**. Thunder above Wind is **Hexagram 32, Duration**.

**Structure.** Both changing lines are the central lines, 2 and 5. They are also the corresponding pair (Lesson 4), one yin and one yang, a classic pairing. The pair of changing lines appear to be "answering" each other.

**The text.** The judgement of Influence speaks of success through receptivity and of taking a partner to heart. Line 2, a yin line, speaks of moving at the calves: acting on impulse brings misfortune, while staying where you are is good. Line 5, a yang line, is at the back of the neck, the part of the body one cannot move consciously, and says there is no regret. Using the traditional scheme, the upper line leads.

**Interpretation.** The reading has a clear pair of advice. At line 2: do not chase. The pull is real, but the calves are where the urge to run begins, and the text recommends staying put. At line 5: let influence work where you cannot force it. You cannot choose to feel or be felt, and there is no need to regret what is simply happening. The relating hexagram is Duration, which is also the partner of Influence in the King Wen sequence. Attraction is the spark, and endurance the question that follows. What lasts is built on steady principles and constant renewal.

**Synthesis and next step.** "Let the closeness grow at its own pace. Don't chase and don't contrive. Think about what commitments I would want, and let consistency, not intensity, show it." A concrete step: arrange the next meeting without grand gestures, and pay attention to how it feels in your body.

**What this reading does not say.** It does not say how the other person feels or what will happen. It speaks only to your conduct.

## Reading 4: Three changing lines

**Question.** *How might I approach a hard conversation with a colleague who has repeatedly taken credit for my work?*

**State.** Angry and rehearsing arguments.

**Throws:** 7, 6, 8, 9, 6, 7.

- Line 1: 7, young yang ⚊
- Line 2: 6, old yin ⚋, **changing**
- Line 3: 8, young yin ⚋
- Line 4: 9, old yang ⚊, **changing**
- Line 5: 6, old yin ⚋, **changing**
- Line 6: 7, young yang ⚊

Lines 1 to 3 are ⚊ ⚋ ⚋: **Thunder**. Lines 4 to 6 are ⚊ ⚋ ⚊: **Fire**. Fire above Thunder is **Hexagram 21, Biting Through**. Flip lines 2, 4 and 5: the lower becomes ⚊ ⚊ ⚋, **Lake**, and the upper becomes ⚋ ⚊ ⚊, **Wind**. Wind above Lake is **Hexagram 61, Inner Truth**.

**Method.** With three changing lines, Lesson 8 suggests reading the judgements of both hexagrams, with the middle changing line (line 4) as the hinge, and the others as colour.

**The text.** Biting Through is about clearing an obstruction cleanly and fairly. Its line texts use the imagery of biting different kinds of meat. Line 2 is soft flesh, so easy to bite that you go too deep, and the old text says there is no blame. Line 4 is the tough, dried gristle: a hard bite, with a valuable piece of metal to be found in it, and good fortune for perseverance in hardship. Line 5 is dried meat, with yellow gold: a firm and central word, with a reminder of danger. Inner Truth, the relating hexagram, speaks of a sincerity strong enough to move the unlikeliest hearts.

**Interpretation.** The primary hexagram gives your instinct good support: there is an obstruction, and it should be faced, not avoided. The changing lines add colour. Line 2 warns against the easy bite that goes too far: rehearsed attacks, going straight to the worst words. Line 4 says the conversation is tough, as hard as bone, and that something valuable lies in it if you persevere. Line 5 says to stay firm and central, aware of risk. The relating hexagram then reframes the whole matter: the conversation will work best if it comes from an open, uncalculating place. The aim is not to win. It is to speak truth plainly, and see what response it brings.

**Extra view.** The nuclear hexagram of Biting Through is Obstruction (39), which may point to your own sense of being blocked. The inversion is Grace (22): the smooth surface of politeness that you may be tempted to keep.

**Synthesis and next step.** "I need to speak, and speak with plain, factual honesty (the dried meat), not with a prepared attack. I need to be willing to listen, since sincerity is what may move them." A concrete step: write three factual sentences about what happened and what you want, and ask for a time to talk.

**A note on boundaries.** If the situation involves harassment, discrimination or anything else that touches on workplace policy or the law, a reading is no substitute for the advice of an appropriate professional or your organisation's procedures.

## What these four share

- **Each reading was about the questioner's conduct.** None predicted an outcome.
- **The structure came first,** and the text confirmed or refined it.
- **The relating hexagram added a direction,** and sometimes, as in Reading 3, it echoed the sequence.
- **The synthesis was short, in plain words, and ended in a small action.** If a reading ends in an elaborate theory and no action, it has probably gone astray.
- **The questioner's state was recorded.** In Reading 4, the note "Angry and rehearsing arguments" is itself a clue to why the line 2 warning is so apt.

## Practice

1. **Redo a reading.** Choose one of the four readings and, without looking back at the interpretation, write your own. Then compare.
2. **Complete a casting.** Do a full casting with a real question, following the six-step method. Write it up in the same format as these four readings.
3. **Spot the mistake.** Here is a weak interpretation of Reading 2: "The hexagram is Limitation. So I will have to restrict myself severely, and things will get hard." Write what is wrong with it, and rewrite it.
4. **Read a past reading again.** Take a reading you did earlier in the course and add a structural reading, the nuclear and inverted hexagrams, and a one-line synthesis. What do you now see that you missed?

## Reflection

- Which of the four readings did you find most convincing, and which least? Why?
- Notice how each synthesis ended in a small action. What small action would you take from your latest reading?
- Where do you see yourself most likely to slip into prediction instead of reflection?
`,
  },
  {
    title: "Practice, Ethics and the Capstone Portfolio",
    slug: "practice-ethics-and-capstone",
    description:
      "Journaling and a daily practice, reading for yourself and others, professional boundaries, difficult answers, and a capstone portfolio with a suggested eight-week pacing.",
    duration_minutes: 45,
    content: `## A practice you can live with

You now have the tools: structure, casting, changing lines, sixty-four hexagrams, optional extras and a method for working with the text. This last lesson is about using them well over time. It covers keeping an I Ching journal and a daily practice, reading for yourself and for others, handling difficult answers, the boundaries that keep the practice honest, and a capstone portfolio that gathers what you have learned. It also lays out a way to pace the whole course.

## The I Ching journal

If you keep only one habit from this course, keep this one. A journal turns scattered readings into learning, and in a few months it becomes a commentary on the book that is truly your own. Your Sanctuary journal is private to you and is a fitting place for it.

For each reading, record:

1. **The date and the question,** written before you cast.
2. **Your state:** mood, hopes and fears, in a line or two.
3. **The throws,** the primary hexagram, the changing lines and the relating hexagram.
4. **First impressions,** written before you open any book: what the two trigrams suggest, the images that stand out.
5. **The texts that struck you,** in your own paraphrase.
6. **Your synthesis,** in a few sentences, and the one small action it suggests.
7. **A follow-up note,** added later, on what actually happened and how the reading looks now.

The follow-up note is the secret ingredient. It teaches you about the hexagrams, and also about yourself: which of your interpretations were wishful, which were wise, and where your fears coloured the answer. Resist the urge to edit earlier entries. The record of your first impressions is the valuable part.

Once a month, read back through the entries. Look for **recurring hexagrams, recurring questions, and recurring emotions.** If the same hexagram keeps appearing, ask what you are not yet acting on. If the same worry sits in every question, the worry is the subject.

## A daily practice

A daily practice can be very small. Here are three versions you might try, from lightest to fullest.

- **The one-minute version.** In the morning, draw or throw a single hexagram (one coin, six tosses, or a number). Read the name and the structure. In the evening, write one line about where it showed up.
- **The ten-minute version.** Cast a hexagram with the three-coin method, with a standing question such as *What do I need to bring to today?* Read the judgement and image in your translation, and write three sentences.
- **The weekly depth.** One careful reading a week on a real question, with a full journal entry, and one monthly review.

Whichever you choose, take a regular break. If the practice starts to feel compulsive, put the coins away for a while.

A word of caution about daily readings: it is easy to start treating the daily hexagram as a forecast, "today will be a Standstill day". Treat it instead as a **theme to notice and a quality to practise**, in the way you would work with any contemplative prompt.

## Reading for yourself, and for others

**Reading for yourself** is the heart of the practice, and it has its own hazards.

- **Projection.** When you are emotionally invested, you will find what you hope or fear in any hexagram. Writing your state before casting, and the follow-up notes afterwards, are your best defences.
- **Repeat asking.** If you cast again and again until you like the result, you are not consulting. Stop, and ask what you are afraid of.
- **Dependence.** If you feel unable to make a decision without casting, take a break. The book is a conversation partner, not a replacement for your judgement.

**Reading for others** carries more responsibility, and the principles from the introductory course apply with full force.

- **Consent.** Read only for people who want a reading, and let them stop at any time.
- **Open questions.** Help the person turn their question into an open, self-directed one, as in Lesson 5.
- **Describe before interpreting.** Name the images, then offer your reading as a possibility. "One way to read this is..." "Does that resonate?"
- **Let them speak.** The questioner knows their situation. Your job is to offer images and questions that help them think.
- **No predictions, no verdicts.** You never tell someone what will happen, whom they will marry, whether they will get well, or when someone will die.
- **No spying.** Do not read about what a third party thinks, feels or does without their awareness.
- **Confidentiality.** What is said in a reading stays between you, unless there is a serious risk of harm.
- **No dependence and no fear-selling.** A reading should leave the person more confident in their own judgement. Never frighten anyone into paying for protection, and never claim to remove curses or guarantee results.

## Professional boundaries: when to refer

The I Ching is a tool for reflection. It is not medical, mental-health, legal or financial advice, and it must never replace it.

- **Medical.** You can talk about how someone feels about a health decision, or what questions they could take to their doctor. You never tell anyone to start, stop or change treatment, and you never read to predict illness, pregnancy or death.
- **Mental health.** If the person (or you) is experiencing persistent low mood, panic, trauma or thoughts of self-harm, encourage them to speak with a qualified mental-health professional. If there is any risk of immediate harm, contact local emergency services or a crisis line right away. A reading is not the place to manage a crisis.
- **Legal.** A reading cannot tell you what to do in a legal matter. Consult a solicitor or attorney.
- **Financial.** A reading cannot tell you whether to buy, sell or invest. Consult a qualified adviser.

If you read for others, say these limits plainly at the start. If a question touches on any of these areas, reframe it toward the person's feelings, values and next step, and encourage them to seek the right professional.

## Difficult hexagrams and difficult answers

Some hexagrams sound alarming: Splitting Apart, Standstill, Oppression, Conflict, Darkening of the Light, Obstruction, The Abysmal (Water). Remember three things.

1. **A hexagram describes a condition, not a doom.** Splitting Apart describes a structure eroding, and in the same breath advises how to behave: hold still, protect the essentials, let go of what is already falling. The difficult hexagrams are often the most practical ones, because they were written for hard times.
2. **The hexagram always comes with a stance.** Even in Oppression, the counsel is to conserve your energy, keep faith and do not waste breath defending yourself. There is a way of meeting it.
3. **Cycles turn.** Splitting Apart opens into Return. Standstill is followed by Fellowship. The book itself says that things move.

A simple protocol when a reading shakes you:

1. **Pause.** Put the book down and breathe. Do not cast again.
2. **Name the feeling.** Fear? Anger? Relief? Often the feeling points to an existing worry.
3. **Read the counsel.** What does the hexagram suggest you do, not just what it says is happening?
4. **Find the smallest next step.**
5. **Talk to someone** you trust. If the concern is serious, speak to a qualified professional.

When a reading seems to **make no sense**, sleep on it, read your translation's commentary, and write what puzzles you. Come back in a few days. Often the meaning arrives later, or it becomes clear that the question was not the one you needed to ask.

When a reading says **exactly what you hoped to hear**, be a little suspicious. Ask what you might be reading in, and what a sceptical friend would say.

## Respect, again

The I Ching belongs to a living cultural and intellectual tradition, with scholars and practitioners who have devoted lifetimes to it. Approach it as a guest. Learn from the translators and historians. Do not claim authority over "Chinese wisdom". Be honest about what is history, what is tradition and what is your own belief, as we said in Lesson 1. And when you teach or share, give credit and invite people to look at more than one source.

## The capstone portfolio

The portfolio is a collection of exercises that together show what you have learned, and it is for your own benefit. There is no marker but you. Keep it in your Sanctuary journal or a notebook.

1. **The trigram chart.** Draw the eight trigrams with their lines, images, qualities, family roles, and their places in the Early Heaven and Later Heaven arrangements.
2. **Ten builds.** Make ten complete castings by the three-coin method, with the primary hexagram, changing lines and relating hexagram for each. Add the nuclear and inverted hexagram for three of them.
3. **A method comparison.** Perform a casting by yarrow stalks (or a practice version) and one by the plum blossom method. Write a page on how they felt and what differed.
4. **Thirty days.** Keep a daily practice log for thirty days, using the version of your choice, with a short weekly summary.
5. **Three written readings.** Write up three real readings, following the format of Lesson 15, one of which has at least two changing lines. Include follow-up notes.
6. **Four pairs.** Choose four pairs of hexagrams and write a page on each, covering what each means, how they relate, and an example from your own life.
7. **A translation essay.** Compare the same hexagram in three translations, in about five hundred words. What does each choose to emphasise, and what do you learn from the differences?
8. **Your own commentary.** For eight hexagrams of your choice, write a twelve-word summary, a paragraph in your own words, and the question it asks of you.
9. **Your code of practice.** Write five to eight sentences describing how you will practise: what you will ask, what you will not ask, how you will read for others, and when you will seek professional help.
10. **A letter to yourself.** Write a letter to be opened in a year, describing what you have learned, what you still wonder about and what you hope to be doing with the book.

## Pacing the eight weeks

This course is designed for about eight weeks, but you are welcome to go faster or slower. One suggested pacing:

- **Week 1:** Lessons 1 and 2 (history, yin and yang).
- **Week 2:** Lessons 3 and 4 (trigrams, lines and building hexagrams).
- **Week 3:** Lessons 5, 6 and 7 (questions and casting methods).
- **Week 4:** Lessons 8 and 9 (changing lines, the sequence).
- **Weeks 5 and 6:** Lessons 10 to 13 (the sixty-four hexagrams), with daily practice.
- **Week 7:** Lessons 14 and 15 (advanced techniques, the text and worked readings).
- **Week 8:** This lesson, and the capstone portfolio.

Where to go next: keep reading translations, keep your journal, and revisit the hexagram lessons after you have a few months of readings behind you. They will read differently. The book rewards slow acquaintance. After a year, you may find that the most useful thing it taught you was how to ask a better question.

## Reflection

- Write the five to eight sentences of your own code of practice now. Put them where you will see them.
- What is the single habit from this course that you most want to keep?
- Looking back to the page you wrote in Lesson 1 (what you know, what tradition says, what you suspect), what has changed in your thinking?
`,
  },
];
