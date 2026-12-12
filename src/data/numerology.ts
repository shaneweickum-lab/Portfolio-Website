/**
 * Numerology reference text. Written for reflection, not prediction: each number is a lens with gifts
 * and shadows, never a verdict.
 */

export interface NumberMeaning {
  n: number;
  slug: string;
  title: string;
  keywords: string[];
  essence: string;
  gifts: string[];
  shadows: string[];
  lifePath: string;
  expression: string;
  soulUrge: string;
  personality: string;
  love: string;
  work: string;
  /** Personal Year text (1–9 only). */
  year?: string;
  question: string;
  affirmation: string;
  tarot: string;
  /** Planet in Cheiro's (Chaldean) tradition. */
  planet?: string;
  master?: boolean;
}

export const NUMBERS: NumberMeaning[] = [
  {
    n: 1, slug: "1", title: "The Initiator",
    keywords: ["Beginnings", "Independence", "Will", "Courage", "Leadership"],
    essence: "One is the first step out of the void: the spark that says \"I am\". It carries the energy of initiative, self-direction and the courage to go first, before anyone else has drawn the map.",
    gifts: ["Courage to start what others only talk about", "Original thinking", "Self-reliance and drive", "Natural leadership"],
    shadows: ["Stubbornness or impatience", "Difficulty asking for help", "Self-focus that forgets others", "Fear of failing in public"],
    lifePath: "Your path is about learning to stand on your own and trust your own judgement. Life keeps handing you chances to lead, begin and pioneer, and the lesson is to do it with confidence rather than force.",
    expression: "You are built to originate. Your talents show most when you are free to set the direction, make decisions and carry an idea from nothing to something.",
    soulUrge: "Deep down you long to be your own person: to be free to choose, to achieve something that is unmistakably yours, and to be respected for it.",
    personality: "Others see someone capable, direct and self-possessed. You can come across as a natural leader, sometimes before you feel like one.",
    love: "Needs a partner who admires their drive and gives them room. Learns, through love, that leaning on someone is not weakness.",
    work: "Thrives when founding, leading, inventing or working independently. Struggles when micromanaged.",
    year: "A year of new beginnings. Plant seeds: start the project, make the move, set the intention. What you begin now shapes the next nine years.",
    question: "Where in my life am I waiting for permission I do not need?",
    affirmation: "I trust myself to begin.",
    tarot: "The Magician (I)", planet: "Sun",
  },
  {
    n: 2, slug: "2", title: "The Peacemaker",
    keywords: ["Partnership", "Sensitivity", "Diplomacy", "Patience", "Intuition"],
    essence: "Two is the meeting of one with another. It is the number of relationship, receptivity and balance, of hearing what is not being said and finding the place where two sides can meet.",
    gifts: ["Deep empathy and tact", "A gift for cooperation", "Patience with detail and process", "Quiet intuition"],
    shadows: ["Over-sensitivity to criticism", "People-pleasing", "Indecision", "Losing yourself in others' needs"],
    lifePath: "Your path is one of connection. You are here to learn the power of gentleness, cooperation and partnership, and to value your own needs as much as you honour everyone else's.",
    expression: "Your talents are diplomacy, mediation and support. You make teams work, notice what others miss and bring people together.",
    soulUrge: "You long for harmony, closeness and a sense of belonging. Peace at home and a true partnership matter more to you than recognition.",
    personality: "Others see someone warm, approachable and easy to be around. People tend to confide in you.",
    love: "Devoted and attentive. Needs reassurance and gentleness, and grows by learning to say what they want out loud.",
    work: "Shines in counselling, mediation, support roles, the arts, and any work that depends on trust between people.",
    year: "A year of patience and partnership. Seeds planted last year grow slowly. Cooperate, listen and tend relationships rather than forcing results.",
    question: "Whose peace am I keeping at the cost of my own?",
    affirmation: "My sensitivity is a strength.",
    tarot: "The High Priestess (II)", planet: "Moon",
  },
  {
    n: 3, slug: "3", title: "The Creator",
    keywords: ["Expression", "Joy", "Creativity", "Communication", "Optimism"],
    essence: "Three is what is born when one and two come together: the child, the song, the story. It is the number of self-expression, imagination and the joy of being alive.",
    gifts: ["Creative talent with words, art or performance", "Infectious optimism", "Social ease and humour", "Imagination"],
    shadows: ["Scattered energy", "Avoiding depth with charm", "Self-doubt behind a bright face", "Leaving things unfinished"],
    lifePath: "Your path is about expression. You are here to create, communicate and uplift, and to learn the discipline that lets your gifts become something lasting.",
    expression: "You have a natural gift with language, art and people. Your talents flourish wherever you can inspire, entertain or tell a story.",
    soulUrge: "You long to express what is inside you and to be seen for it. Beauty, play and creative freedom feed your soul.",
    personality: "Others see someone lively, charming and fun. You light up a room, sometimes without trying.",
    love: "Playful, romantic and affectionate. Needs a partner who enjoys their spark and gently grounds them.",
    work: "Thrives in writing, design, performance, teaching, marketing and anything social or creative.",
    year: "A year of expression and expansion. Socialise, create, share your voice. Enjoy it, but watch for scattering your energy across too many things.",
    question: "What wants to be expressed through me that I keep postponing?",
    affirmation: "My joy is worth sharing.",
    tarot: "The Empress (III)", planet: "Jupiter",
  },
  {
    n: 4, slug: "4", title: "The Builder",
    keywords: ["Foundation", "Order", "Discipline", "Loyalty", "Practicality"],
    essence: "Four is the square, the four corners, the four seasons: structure that can hold weight. It is the number of steady work, reliability and building something that lasts.",
    gifts: ["Dependability and integrity", "Practical problem-solving", "Patience with long work", "Organisation"],
    shadows: ["Rigidity and resistance to change", "Overwork", "Seeing only limits", "Difficulty relaxing"],
    lifePath: "Your path is about building solid foundations, in work, family and self. You learn that discipline is a form of love, and that structure exists to serve life, not confine it.",
    expression: "Your talents are organisation, craftsmanship and follow-through. You turn ideas into systems that work.",
    soulUrge: "You long for security, order and the satisfaction of something well made. Stability is how you feel safe.",
    personality: "Others see someone grounded, trustworthy and serious. You are the person people rely on.",
    love: "Loyal, steady and committed. Shows love through acts of care and reliability more than words.",
    work: "Excels in building, engineering, finance, administration, craft and any field that rewards method.",
    year: "A year of work and foundations. Put in the effort, get organised, look after your health. Progress is steady rather than fast, and it lasts.",
    question: "Am I building a structure that shelters me, or one that confines me?",
    affirmation: "Step by step, I build what lasts.",
    tarot: "The Emperor (IV)", planet: "Uranus",
  },
  {
    n: 5, slug: "5", title: "The Adventurer",
    keywords: ["Freedom", "Change", "Curiosity", "Adaptability", "Experience"],
    essence: "Five sits in the middle of the numbers, pulled every way at once. It is the number of the senses, movement and change: the urge to taste, travel and learn through experience.",
    gifts: ["Adaptability and quick thinking", "Curiosity and a love of learning", "Charisma and persuasion", "Courage in the face of change"],
    shadows: ["Restlessness", "Excess and impulsiveness", "Fear of commitment", "Escaping rather than facing"],
    lifePath: "Your path is about freedom and its responsible use. Life brings change, travel and variety, and the lesson is to find freedom within yourself rather than always in the next new thing.",
    expression: "Your talents are versatility, communication and resourcefulness. You thrive with variety and people.",
    soulUrge: "You long for freedom, adventure and the full range of experience. Routine feels like a cage to your soul.",
    personality: "Others see someone magnetic, lively and a little unpredictable. You seem to have stories everywhere.",
    love: "Exciting and generous, needs space and novelty. Grows through learning that devotion can be an adventure too.",
    work: "Thrives in travel, sales, media, entrepreneurship and roles that change often.",
    year: "A year of change and freedom. Expect movement, surprises and new experiences. Stay flexible and choose your changes rather than reacting to them.",
    question: "Am I moving towards something, or running from something?",
    affirmation: "I welcome change and stay true to myself.",
    tarot: "The Hierophant (V)", planet: "Mercury",
  },
  {
    n: 6, slug: "6", title: "The Nurturer",
    keywords: ["Love", "Responsibility", "Home", "Service", "Harmony"],
    essence: "Six is the number of the heart and the hearth. It carries care, beauty and responsibility: the urge to protect, heal and make a home where others can rest.",
    gifts: ["Compassion and care", "A strong sense of responsibility", "An eye for beauty and harmony", "Healing presence"],
    shadows: ["Over-giving and martyrdom", "Perfectionism", "Interfering in others' lives", "Neglecting their own needs"],
    lifePath: "Your path is about love and responsibility. You are here to care for others, community and home, and to learn that you belong among the people you care for too.",
    expression: "Your talents are nurturing, counselling, teaching and creating beauty. People feel safe around you.",
    soulUrge: "You long to love and be loved, to have a harmonious home and to be needed by people who matter to you.",
    personality: "Others see someone kind, responsible and comforting. You often become the parent of every group.",
    love: "Devoted, protective and romantic. Needs to learn the difference between caring for and caretaking.",
    work: "Shines in healing, teaching, counselling, design, hospitality and community work.",
    year: "A year of home, family and responsibility. Relationships deepen or ask for honest attention. Beautify your space and offer care, including to yourself.",
    question: "Do I care for myself with the same devotion I give others?",
    affirmation: "I give from fullness, not from fear.",
    tarot: "The Lovers (VI)", planet: "Venus",
  },
  {
    n: 7, slug: "7", title: "The Seeker",
    keywords: ["Wisdom", "Introspection", "Mystery", "Analysis", "Spirituality"],
    essence: "Seven is the number of the inner search: the seven days, the seven notes, the seven visible planets of the ancients. It turns inward and asks what lies beneath the surface of things.",
    gifts: ["Depth of thought and insight", "Spiritual sensitivity", "Analytical brilliance", "Comfort with solitude"],
    shadows: ["Isolation and aloofness", "Scepticism that closes the heart", "Overthinking", "Difficulty trusting"],
    lifePath: "Your path is the search for truth. You are here to study, question and go deep, and to learn that faith and reason can walk together.",
    expression: "Your talents are research, analysis, reflection and spiritual insight. You see what others overlook.",
    soulUrge: "You long for understanding, quiet and meaning. Your soul needs time alone to hear itself.",
    personality: "Others see someone reserved, thoughtful and a little mysterious. You may seem older than your years.",
    love: "Loyal and deep once trust is built. Needs a partner who respects their solitude and their inner world.",
    work: "Excels in research, science, writing, analysis, technology and spiritual or philosophical work.",
    year: "A year of reflection and inner work. Slow down, study, rest and listen. Answers come from within rather than from pushing outward.",
    question: "What do I already know, if I let myself be still long enough to hear it?",
    affirmation: "In stillness I find my truth.",
    tarot: "The Chariot (VII)", planet: "Neptune",
  },
  {
    n: 8, slug: "8", title: "The Powerhouse",
    keywords: ["Power", "Abundance", "Authority", "Ambition", "Balance"],
    essence: "Eight, laid on its side, is the sign of infinity: what flows out flows back. It is the number of material mastery, authority and the right use of power and resources.",
    gifts: ["Executive ability and vision", "Resilience after setbacks", "Financial and practical judgement", "Confidence and authority"],
    shadows: ["Workaholism", "Control and status-seeking", "Judging worth by success", "Fear of losing power"],
    lifePath: "Your path is about mastering the material world with integrity. Power, money and authority come to you as lessons: how to hold them, share them and stay true while you do.",
    expression: "Your talents are leadership, management and getting results. You see the big picture and how to make it real.",
    soulUrge: "You long for achievement, security and the respect that comes with it. You want your efforts to count.",
    personality: "Others see someone capable, ambitious and in command. You may seem more confident than you feel.",
    love: "Generous and protective. Needs to remember that love is not another thing to be managed or won.",
    work: "Thrives in business, finance, law, leadership and any field where vision meets execution.",
    year: "A year of power and harvest. Effort from earlier years can pay off. Step into authority, handle money wisely and act with integrity.",
    question: "What does real abundance look like for me, beyond what can be counted?",
    affirmation: "I use my power with integrity.",
    tarot: "Strength (VIII)", planet: "Saturn",
  },
  {
    n: 9, slug: "9", title: "The Humanitarian",
    keywords: ["Compassion", "Completion", "Wisdom", "Generosity", "Release"],
    essence: "Nine is the last of the single digits: it holds something of every number before it. It is the number of endings, universal love and the wisdom that comes from having lived fully.",
    gifts: ["Compassion for all people", "Generosity and idealism", "Artistic and spiritual depth", "Wisdom beyond their years"],
    shadows: ["Difficulty letting go", "Self-sacrifice to exhaustion", "Disappointment when ideals meet reality", "Holding old grief"],
    lifePath: "Your path is about compassion and release. You are here to serve something larger than yourself and to learn the grace of letting go of what has ended.",
    expression: "Your talents are healing, teaching, art and service. You see the whole picture and care about all of it.",
    soulUrge: "You long to make the world kinder and to give back. Meaning matters more to you than personal gain.",
    personality: "Others see someone warm, wise and generous, often someone who seems to understand everyone.",
    love: "Big-hearted and romantic. Needs to let themselves receive as fully as they give.",
    work: "Shines in healing, the arts, teaching, charity, advocacy and work with a cause.",
    year: "A year of completion and release. Finish what needs finishing, forgive, declutter and let go, to make space for the new cycle that begins next year.",
    question: "What am I ready to release so that something new can begin?",
    affirmation: "I let go with love.",
    tarot: "The Hermit (IX)", planet: "Mars",
  },
  {
    n: 11, slug: "11", title: "The Illuminator", master: true,
    keywords: ["Intuition", "Inspiration", "Insight", "Sensitivity", "Vision"],
    essence: "Eleven is the first master number: two ones standing side by side, like pillars at a gateway. It carries the sensitivity of 2 at a higher voltage, and is linked with intuition, inspiration and spiritual insight.",
    gifts: ["Strong intuition", "The ability to inspire others", "Spiritual and creative vision", "Deep empathy"],
    shadows: ["Nervous tension and anxiety", "Feeling overwhelmed by sensitivity", "Self-doubt about their gifts", "Living in ideals rather than the present"],
    lifePath: "Your path carries a heightened charge. You are here to trust your intuition and share what you see, often as a guide, teacher or artist. On harder days you may live it as a 2, and that is part of the work too.",
    expression: "Your talents are inspiration and insight. You can see possibilities others cannot and put them into words, images or presence.",
    soulUrge: "You long for spiritual meaning and to illuminate something for others. Your inner life runs deep and bright.",
    personality: "Others see someone luminous, sensitive and a little otherworldly.",
    love: "Intensely devoted and intuitive. Needs a calm, understanding partner who grounds their nervous energy.",
    work: "Drawn to teaching, counselling, the arts, spiritual work and anything that uplifts.",
    question: "What does my intuition keep telling me that I keep explaining away?",
    affirmation: "I trust the light I carry.",
    tarot: "Justice (XI)",
  },
  {
    n: 22, slug: "22", title: "The Master Builder", master: true,
    keywords: ["Vision", "Manifestation", "Legacy", "Pragmatism", "Purpose"],
    essence: "Twenty-two joins the intuition of 11 to the practicality of 4. It is often called the most powerful number in numerology: the dreamer who can also build the dream.",
    gifts: ["Large-scale vision", "Practical genius", "Discipline in service of an ideal", "The capacity to leave a legacy"],
    shadows: ["Crushing pressure on themselves", "Fear of falling short of their potential", "Controlling tendencies", "Burnout"],
    lifePath: "Your path invites you to turn great ideas into lasting form, for the benefit of many. The potential is large and so is the pressure; many 22s grow into it slowly, living as a 4 until they are ready.",
    expression: "Your talents combine vision and execution. You can organise people and resources around a purpose larger than yourself.",
    soulUrge: "You long to build something that matters and outlasts you.",
    personality: "Others see someone capable, purposeful and quietly formidable.",
    love: "Loyal and steady, with high standards. Needs a partner who shares their sense of purpose.",
    work: "Drawn to large undertakings: institutions, architecture, organisations, movements.",
    question: "What would I build if I trusted that I could?",
    affirmation: "I turn vision into form, one stone at a time.",
    tarot: "The Fool (0, sometimes numbered XXII)",
  },
  {
    n: 33, slug: "33", title: "The Master Teacher", master: true,
    keywords: ["Compassion", "Healing", "Guidance", "Devotion", "Service"],
    essence: "Thirty-three joins 11 and 22 and reduces to 6, the number of love. It is associated with compassionate service, healing and teaching by example. It is rare as a core number, and some numerologists only recognise it in the Life Path.",
    gifts: ["Profound compassion", "A gift for healing and teaching", "Selfless service", "Creative and emotional depth"],
    shadows: ["Taking on others' pain", "Martyrdom", "Unrealistic standards of goodness", "Neglecting their own life"],
    lifePath: "Your path is devoted to uplifting others through love, teaching and healing. Its lesson is balance: you cannot pour from an empty cup. Many 33s live as a 6 for much of their life.",
    expression: "Your talents are nurturing, counselling and teaching, expressed with unusual warmth and creativity.",
    soulUrge: "You long to ease suffering and bring more love into the world.",
    personality: "Others see someone gentle, wise and deeply caring.",
    love: "Devoted and selfless. Needs a partner who cares for them as fully as they care for everyone else.",
    work: "Drawn to healing, teaching, counselling, ministry and the caring professions.",
    question: "How can I serve without abandoning myself?",
    affirmation: "I am a channel for love, and I am loved too.",
    tarot: "No traditional card; often linked to The World (XXI) through 3 × 7",
  },
];

export const NUMBER_BY_VALUE = new Map(NUMBERS.map((m) => [m.n, m]));
export const meaning = (n: number) => NUMBER_BY_VALUE.get(n) ?? NUMBER_BY_VALUE.get(n > 9 ? Number(String(n).split("").reduce((t, d) => t + Number(d), 0)) : n)!;

// ── Parts of a chart ─────────────────────────────────────────────────────────────────

export interface ChartPart { key: string; title: string; from: string; what: string; how: string }

export const CORE_PARTS: ChartPart[] = [
  { key: "lifePath", title: "Life Path", from: "Birth date",
    what: "The most important number in a chart: the main theme of your life, the lessons and opportunities that keep returning.",
    how: "Reduce the month, the day and the year of birth separately (keeping 11, 22 and 33), add the three results and reduce again." },
  { key: "expression", title: "Expression (Destiny)", from: "Full birth name",
    what: "Your natural talents and abilities, and the way you tend to move towards your goals.",
    how: "Give every letter of your full name at birth its value, reduce each name separately, then add and reduce the totals." },
  { key: "soulUrge", title: "Soul Urge (Heart's Desire)", from: "Vowels of the name",
    what: "Your inner motivation: what you long for when nobody is watching.",
    how: "Add the vowels only (A, E, I, O, U, and Y when it sounds like a vowel), name by name, then reduce." },
  { key: "personality", title: "Personality", from: "Consonants of the name",
    what: "The impression you make on others, the outer door to your house.",
    how: "Add the consonants only, name by name, then reduce." },
  { key: "birthday", title: "Birthday", from: "Day of birth",
    what: "A particular gift you carry, a talent that supports your Life Path.",
    how: "Reduce the day of the month you were born (11 and 22 are kept)." },
  { key: "maturity", title: "Maturity", from: "Life Path + Expression",
    what: "The person you are growing into. Its influence tends to strengthen from mid-life onwards.",
    how: "Add the Life Path and Expression numbers and reduce." },
];

export const DEEPER_PARTS: ChartPart[] = [
  { key: "karmicDebt", title: "Karmic Debt", from: "Compound numbers 13, 14, 16, 19",
    what: "Patterns that ask for extra attention in this life. Traditionally described as lessons carried over; you can also read them simply as places where growth takes more conscious effort.",
    how: "Noticed when 13, 14, 16 or 19 appears on the way to a core number." },
  { key: "karmicLessons", title: "Karmic Lessons", from: "Numbers missing from the name",
    what: "Qualities you may need to develop consciously, because they do not come ready-made.",
    how: "Any of the numbers 1 to 9 that no letter in your full name carries." },
  { key: "hiddenPassion", title: "Hidden Passion", from: "Most frequent number in the name",
    what: "A talent or drive so strong it can shape your choices without you noticing.",
    how: "The number carried by the most letters in your full name." },
  { key: "balance", title: "Balance", from: "Initials",
    what: "How you tend to respond under pressure, and what steadies you.",
    how: "Add the first letter of each name and reduce to a single digit." },
  { key: "subconsciousSelf", title: "Subconscious Self", from: "Count of missing numbers",
    what: "How readily you draw on your inner resources when things go wrong.",
    how: "Nine minus the number of Karmic Lessons." },
  { key: "inclusion", title: "Inclusion Chart", from: "All letters of the name",
    what: "How strongly each number from 1 to 9 is present in your name. Heavy numbers show strengths; empty ones show lessons.",
    how: "Count how many letters carry each value." },
];

export const CYCLE_PARTS: ChartPart[] = [
  { key: "personalYear", title: "Personal Year", from: "Birth month and day + calendar year",
    what: "The theme of the year you are in. Years run in a nine-year cycle, from beginnings (1) to completion (9).",
    how: "Add your birth month, birth day and the current calendar year, each reduced, then reduce to a single digit." },
  { key: "personalMonth", title: "Personal Month", from: "Personal Year + calendar month",
    what: "The flavour of the current month within your year.", how: "Add the Personal Year to the calendar month and reduce." },
  { key: "personalDay", title: "Personal Day", from: "Personal Month + day",
    what: "The tone of a single day.", how: "Add the Personal Month to the day of the month and reduce." },
  { key: "pinnacles", title: "Pinnacles", from: "Birth date",
    what: "Four long chapters of life, each with its own opportunities and atmosphere.",
    how: "Month + day, day + year, the first two added together, and month + year. The first lasts until age 36 minus your Life Path; the next two last nine years each; the fourth lasts for the rest of life." },
  { key: "challenges", title: "Challenges", from: "Birth date",
    what: "The obstacle or lesson that runs alongside each pinnacle.",
    how: "The differences between month, day and year (reduced), in the same four periods." },
];

export const KARMIC_DEBT_TEXT: Record<number, { title: string; text: string }> = {
  13: { title: "13 / 4 · Diligence", text: "The lesson of steady effort. Shortcuts tend to backfire; patient, focused work and finishing what you start bring the breakthroughs." },
  14: { title: "14 / 5 · Moderation", text: "The lesson of freedom used wisely. Excess and avoidance cost more than they seem to; commitment and balance bring real freedom." },
  16: { title: "16 / 7 · Humility", text: "The lesson of rebuilding. Structures built on ego may fall so that something truer can rise. Humility and honesty with yourself open the way." },
  19: { title: "19 / 1 · Interdependence", text: "The lesson of standing on your own without standing alone. Independence matures when you learn to ask for and accept help." },
};

export const KARMIC_LESSON_TEXT: Record<number, string> = {
  1: "Developing self-confidence, initiative and the courage to stand up for yourself.",
  2: "Developing patience, tact and the ability to cooperate and receive.",
  3: "Developing self-expression, joy and confidence in your own voice.",
  4: "Developing discipline, order and the patience for steady work.",
  5: "Developing adaptability and the courage to embrace change and new experience.",
  6: "Developing responsibility in relationships and comfort with commitment and care.",
  7: "Developing trust in your inner life, and the willingness to look beneath the surface.",
  8: "Developing a healthy relationship with money, power and your own authority.",
  9: "Developing compassion, tolerance and the grace to let go.",
};

export const CHALLENGE_TEXT: Record<number, string> = {
  0: "The challenge of choice: all paths are open, so the work is to choose one and commit. It can also bring the gifts of every number.",
  1: "The challenge of independence: standing up for yourself without becoming defensive or domineering.",
  2: "The challenge of sensitivity: not taking everything personally, and not losing yourself to keep the peace.",
  3: "The challenge of expression: sharing what you feel instead of hiding it or scattering it.",
  4: "The challenge of order: finding discipline without rigidity, and patience with slow work.",
  5: "The challenge of freedom: using change wisely, without restlessness or excess.",
  6: "The challenge of responsibility: caring for others without controlling them or neglecting yourself.",
  7: "The challenge of trust: opening up and having faith instead of retreating into doubt or isolation.",
  8: "The challenge of power: a balanced relationship with money, status and control.",
};

export const HARMONY_TEXT = {
  same: "You share the same root number. You understand each other quickly and may mirror each other's strengths and blind spots. Growth comes from encouraging each other's best and gently naming the shadows you share.",
  family: "Your numbers belong to the same traditional family, so you tend to value similar things and move at a similar pace. Rapport comes easily; watch that comfort does not become complacency.",
  complement: "Your numbers come from different families, so each of you brings what the other lacks. That can mean friction, and it can mean a rich, balanced partnership when both of you stay curious about the difference.",
};

export const FAMILY_TEXT = [
  { numbers: "1 · 5 · 7", title: "The independent minds", text: "Value freedom, thought and self-direction." },
  { numbers: "2 · 4 · 8", title: "The builders", text: "Value security, structure and tangible results." },
  { numbers: "3 · 6 · 9", title: "The heart and voice", text: "Value expression, love and meaning." },
];

export const FAQ = [
  { q: "Which name should I use?", a: "For core numbers, use your full name exactly as it appeared at birth, including middle names. Your current or chosen name shows how your energy is expressed now; the calculator can compare the two." },
  { q: "What if I was adopted or my birth name changed?", a: "Use the first full name you were given. If you do not know it, the name you most identify with still offers useful reflection. Treat the result as a conversation, not a ruling." },
  { q: "Is Y a vowel or a consonant?", a: "Both, depending on the sound. In Mary and Lynn it acts as a vowel; in Joy and Yoko it acts as a consonant. The calculator decides automatically, and you can override it." },
  { q: "Why do some calculators give a different Life Path?", a: "There are a few methods. Adding every digit of the date at once can hide master numbers, so this calculator reduces month, day and year separately first, which is the most widely taught approach." },
  { q: "Pythagorean or Chaldean?", a: "Pythagorean (A=1 to I=9, repeating) is the standard for modern Western charts and is used for all core numbers here. Chaldean, popularised by Cheiro, gives letters values by sound and never uses 9; it is offered for names and words." },
  { q: "Can numerology predict my future?", a: "Not in the sense of fixed events. Numbers describe tendencies and timing in a symbolic language. Their value is in the reflection they prompt, and the choices remain yours." },
];
