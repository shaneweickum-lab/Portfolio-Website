// The 56 Minor Arcana. All wording is original.
// Numbering: 1 = Ace ... 10, then Page = 11, Knight = 12, Queen = 13, King = 14.

export type Suit = "wands" | "cups" | "swords" | "pentacles";

export interface MinorCard {
  suit: Suit;
  number: number;
  name: string;
  keywords: string[];
  upright: string;
  reversed: string;
  description: string;
}

const RANKS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];

const SUIT_THEME: Record<Suit, string> = {
  wands: "The suit of Wands speaks of fire: will, passion, creativity and action.",
  cups: "The suit of Cups speaks of water: feeling, relationship, intuition and the heart.",
  swords: "The suit of Swords speaks of air: thought, truth, communication and decision.",
  pentacles: "The suit of Pentacles speaks of earth: work, body, resources and what we build.",
};

type Entry = [string[], string, string]; // keywords, upright, reversed

const WANDS: Entry[] = [
  [["spark", "inspiration", "potential"], "A fresh surge of drive and possibility. Something wants to be started, so follow the spark.", "The energy is there but blocked. Doubt, delay or scattered focus keep the idea from catching fire."],
  [["planning", "choice", "horizon"], "You hold early success and are deciding where to go next. Think beyond what is comfortable.", "Fear of the unknown keeps you close to home. A plan stays on paper or the next step feels too big."],
  [["expansion", "foresight", "progress"], "Your efforts are bearing fruit and the view is widening. Keep an eye on the horizon as you build.", "Delays or poor planning frustrate the launch. Expectations may be running ahead of reality."],
  [["celebration", "stability", "home"], "A moment of rest and shared joy after real effort. A foundation has been laid, so enjoy it.", "Tension or instability in a place that should feel safe. A celebration is postponed or feels hollow."],
  [["competition", "friction", "conflict"], "Many voices and egos pull in different directions. It is a time of friendly or unfriendly contest.", "Conflict is easing or being avoided. Tension simmers beneath a forced peace."],
  [["victory", "recognition", "confidence"], "Public success and well-earned praise. Your effort has been seen, so carry it with grace.", "Pride, or fear of being unrecognised. Success feels out of reach or comes with strings attached."],
  [["defence", "persistence", "stand"], "You hold a position that matters to you and others are pressing. Stand firm and trust your stance.", "Overwhelm or retreat. You may be giving ground that is worth defending, or digging in unnecessarily."],
  [["speed", "movement", "momentum"], "Events accelerate and messages arrive fast. Ride the current and act while it lasts.", "Delays, crossed wires and scattered energy. Rushing creates errors, so slow down to regroup."],
  [["resilience", "boundaries", "last stretch"], "Weary but not beaten. You have come far, and the last stretch asks for guarded determination.", "Exhaustion or paranoia has taken hold. You may be defending against threats that are past."],
  [["burden", "responsibility", "commitment"], "You carry a heavy load of your own making. Success has brought obligations, so consider what to put down.", "A load is finally set down, or it has become too much. Time to delegate or let go of what is not yours."],
  [["exploration", "enthusiasm", "message"], "A curious, energetic beginner brings news or a fresh idea. Say yes to the adventure.", "Restlessness or half-finished starts. Enthusiasm outpaces follow-through."],
  [["adventure", "impulse", "drive"], "Bold energy pursuing a goal at speed. Passion carries you, so keep a hand on the reins.", "Recklessness or burnout. Charging ahead without direction, or stalling before the finish."],
  [["warmth", "confidence", "magnetism"], "Charismatic, creative and generous. Draw others in with sincere warmth and a clear sense of self.", "Self-doubt or a need for attention. Warmth turns possessive, moody or draining."],
  [["vision", "leadership", "authority"], "A leader with a bold vision and the will to realise it. Inspire others and lead by example.", "Domineering or impatient leadership. Vision without listening, or a plan that burns people out."],
];

const CUPS: Entry[] = [
  [["new feeling", "compassion", "openness"], "An overflowing of feeling: a fresh bond, creative flow or spiritual opening. Let your heart receive.", "Emotions are held back or spilled carelessly. A connection or gift feels blocked."],
  [["partnership", "mutuality", "attraction"], "Two hearts meet in balance and respect. A bond, a truce or a real collaboration is possible.", "Imbalance or a breakdown in communication. One side gives more, or the spark has faded."],
  [["friendship", "joy", "community"], "Shared celebration and support from kindred spirits. Enjoy the company that lifts you up.", "Gossip, cliques or overindulgence. Someone is left out or the mood is performative."],
  [["apathy", "contemplation", "reevaluation"], "Turned inward and unmoved by what is on offer. Pause to ask what you actually want.", "A new awareness stirs. You are ready to look up and accept an invitation you had overlooked."],
  [["loss", "regret", "grief"], "Grief for what has spilled. Honour the loss, then notice what remains standing behind you.", "Beginning to heal. You turn from the spilled cups toward what is left and what is possible."],
  [["nostalgia", "innocence", "kindness"], "A gentle return to the past, a childhood friend or simple generosity. Let memory comfort you.", "Stuck in the past or idealising it. Time to let old patterns go and live in the present."],
  [["illusion", "wishful thinking", "options"], "Many dreams and possibilities appear. Separate fantasy from what can be built.", "Clarity cuts through the haze. Choices narrow and you can commit to what is real."],
  [["leaving", "seeking", "deeper meaning"], "You walk away from what no longer satisfies in search of something truer. It is an honest, quiet departure.", "Fear of leaving or aimless drifting. Staying in a situation that no longer feeds you."],
  [["contentment", "satisfaction", "gratitude"], "Wishes fulfilled and a quiet sense of enough. Savour what you have worked for.", "Smugness or an empty fulfilment. Success that does not satisfy suggests a deeper want."],
  [["harmony", "family", "fulfilment"], "Lasting emotional abundance and a home full of belonging. Your heart's true wish is nearby.", "Strain behind an ideal image. Family or group dynamics need attention and honesty."],
  [["tenderness", "imagination", "message"], "A sensitive, creative messenger arrives with an emotional invitation. Be open to intuition.", "Emotional immaturity or mixed messages. Daydreams that do not turn into action."],
  [["romance", "idealism", "offer"], "A charming, sincere approach with an invitation from the heart. Follow your feelings with care.", "Moodiness, empty promises or unrealistic romance. Be wary of charm without substance."],
  [["empathy", "intuition", "care"], "Deeply receptive and nurturing. Trust your emotional intelligence and hold space for others.", "Over-identifying with others' pain. Boundaries blur and feelings overflow."],
  [["emotional balance", "wisdom", "diplomacy"], "Calm mastery of the heart. You respond with compassion and measured judgement.", "Suppressed feelings or manipulation. Composure on the surface, turmoil beneath."],
];

const SWORDS: Entry[] = [
  [["clarity", "truth", "breakthrough"], "A moment of clear insight cuts through confusion. Speak the truth plainly.", "Muddled thinking or harsh words. Clarity is blocked by bias or overthinking."],
  [["stalemate", "denial", "avoidance"], "A difficult choice is being put off. Lowering your guard may be the only way to see what is true.", "The blindfold slips. Pressure to decide mounts, or information finally surfaces."],
  [["clouded judgement", "emotion over logic", "an unsteady mind"], "Feeling is getting in the way of clear thinking. A situation that calls for logic is being handled emotionally, and the grief that follows comes from that.", "The mind steadies and feeling is set aside long enough to think. Or emotion is being denied while it quietly clouds the judgement."],
  [["rest", "recovery", "retreat"], "A necessary pause. Withdraw, restore your mind and let the mental noise settle.", "Restlessness or burnout. Rest is refused or you are returning too soon."],
  [["conflict", "hollow victory", "tension"], "A win that costs too much. Choose your battles and ask what the contest is really about.", "Reconciliation, or lingering resentment. Time to let the argument end."],
  [["transition", "passage", "moving on"], "A slow, quiet journey toward calmer waters. Carry only what you need and trust the crossing.", "Resistance to leaving or a stalled transition. Old burdens come along unexamined."],
  [["strategy", "stealth", "resourcefulness"], "Careful, independent action. Be clever, but be honest with yourself about what you are avoiding.", "Being found out, or choosing honesty. Time to ask for help rather than going it alone."],
  [["restriction", "self-limitation", "feeling trapped"], "You feel bound by circumstances or beliefs. Notice how much of the cage is imagined.", "Freedom returns. You see a way out and begin to take it."],
  [["anxiety", "worry", "sleeplessness"], "Night thoughts and mental weight. Worry often looms larger than reality, so seek support.", "Fears begin to ease, or are being hidden. Reaching out brings relief."],
  [["ending", "rock bottom", "release"], "A painful but final ending. The worst is behind you and dawn is on the horizon.", "Refusing to let something end, or a recovery that is slow but real."],
  [["curiosity", "alertness", "inquiry"], "A sharp, inquisitive mind with new ideas to test. Ask questions and keep learning.", "Gossip, hasty words or scattered thinking. Curiosity turns into suspicion or carelessness."],
  [["ambition", "decisiveness", "speed"], "Fast-moving intellect and drive. Charge at the problem, but think about the consequences.", "Impulsiveness, bluntness or arguments. Speed without listening hurts others."],
  [["perception", "independence", "honesty"], "Clear, direct and fair. Speak from experience and cut through illusion with kindness.", "Cold, bitter or overly critical. Past pain leads to harshness or isolation."],
  [["authority", "intellect", "truth"], "Rational mastery and fair judgement. Use logic and ethics to guide a difficult decision.", "Misused authority or detachment. Rules without compassion, or manipulation through argument."],
];

const PENTACLES: Entry[] = [
  [["opportunity", "prosperity", "seed"], "A tangible new beginning in money, work or health. Plant the seed and tend it.", "A missed chance or a shaky plan. Resources are scarce or being spent without foresight."],
  [["balance", "juggling", "adaptability"], "Keeping several demands in motion. Stay flexible and prioritise what matters.", "Overwhelm or disorganisation. Too many balls in the air and some will drop."],
  [["teamwork", "craft", "skill"], "Quality work done well, together. Collaboration and mastery earn recognition.", "Poor teamwork or shortcuts. Lack of effort or unclear roles undermines results."],
  [["security", "saving", "control"], "Holding steady and protecting what you have. Stability is good, but clutching tightly narrows life.", "Letting go of rigid control, or greed. Generosity loosens a tight grip."],
  [["hardship", "scarcity", "isolation"], "A lean time of worry about money or health. Help is nearby if you are willing to ask.", "Recovery begins, or you remain stuck in a story of lack. Support is coming into view."],
  [["generosity", "fairness", "exchange"], "Giving and receiving in balance. Share what you can with clear, kind boundaries.", "Strings attached or unequal exchange. Debts and favours need honest accounting."],
  [["patience", "assessment", "long-term"], "A pause to review your harvest. Be patient and judge whether the work needs a change in direction.", "Impatience or wasted effort. Frustration about slow results invites reassessment."],
  [["apprenticeship", "diligence", "craft"], "Devotion to practice. Quiet, focused work builds real skill.", "Perfectionism or dull repetition. Effort scatters, or the work has lost its meaning."],
  [["independence", "refinement", "self-reliance"], "Comfort and self-sufficiency earned by your own efforts. Enjoy what you have created.", "Reliance on appearances or someone else's money. Independence may be shaky."],
  [["legacy", "wealth", "family"], "Lasting security and a shared inheritance. Think about what you are building for those who follow.", "Family or money disputes. Foundations are unstable or tradition feels like a cage."],
  [["study", "ambition", "groundwork"], "A careful student of practical matters. Start small, learn well and set goals.", "Procrastination or unrealistic plans. Opportunities slip away through lack of focus."],
  [["reliability", "routine", "thoroughness"], "Steady, methodical progress. Slow and dependable wins the long course.", "Stagnation or stubbornness. Routine has become a rut, or perfectionism stalls the work."],
  [["nurture", "practicality", "abundance"], "A warm, grounded provider. Care for your body, home and resources with generosity.", "Neglecting self-care or smothering others. Work and worry crowd out comfort."],
  [["stewardship", "prosperity", "security"], "A reliable, generous steward of resources. Success comes from discipline and sound judgement.", "Greed, rigidity or poor financial choices. Status is valued more than substance."],
];

const BY_SUIT: Record<Suit, Entry[]> = { wands: WANDS, cups: CUPS, swords: SWORDS, pentacles: PENTACLES };
const SUITS: Suit[] = ["wands", "cups", "swords", "pentacles"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const MINOR_ARCANA: MinorCard[] = SUITS.flatMap((suit) =>
  BY_SUIT[suit].map(([keywords, upright, reversed], i) => ({
    suit,
    number: i + 1,
    name: `${RANKS[i]} of ${cap(suit)}`,
    keywords,
    upright,
    reversed,
    description: SUIT_THEME[suit],
  }))
);
