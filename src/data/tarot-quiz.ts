/**
 * Major Arcana quiz for "Tarot: The Complete Course". Answers live here on the server and are only
 * revealed after a quiz is submitted. Numbering follows the Rider-Waite-Smith order used in the lessons.
 */
export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number; // index into options
  explain: string;
}

export const MAJOR_ARCANA_QUIZ: QuizQuestion[] = [
  { id: "count", prompt: "How many cards are in the Major Arcana?", options: ["14", "22", "56", "78"], answer: 1,
    explain: "There are 22 Major Arcana, numbered 0 (The Fool) to 21 (The World). The 56 Minor Arcana make up the rest of the 78." },
  { id: "strength-number", prompt: "In the Rider-Waite-Smith numbering used in this course, which number is Strength?", options: ["VIII", "XI", "XIV", "XVII"], answer: 0,
    explain: "Strength is VIII and Justice is XI in the Rider-Waite-Smith tradition. Marseille-pattern decks usually swap them." },
  { id: "fool-seeker", prompt: "In a personal reading, who does The Fool represent?", options: ["The querent's rival", "The seeker themselves", "A teacher", "A future event"], answer: 1,
    explain: "In a personal reading The Fool is the seeker. The cards reflect free will and potential, not a fixed fate." },
  { id: "magician-tools", prompt: "Which four objects lie on The Magician's table?", options: ["Cup, sword, wand, pentacle", "Key, scroll, lantern, crown", "Chalice, dagger, coin, torch", "Wheel, scales, sword, rose"], answer: 0,
    explain: "The four suit objects say that everything required is available. The question is whether you will gather it and act." },
  { id: "lemniscate", prompt: "The sideways figure eight (lemniscate) above the head appears in which pair of cards?", options: ["The Hermit and The Star", "The Magician and Strength", "Death and The Tower", "The Empress and The Sun"], answer: 1,
    explain: "The lemniscate in The Magician and Strength is read as endless flow and capability." },
  { id: "priestess", prompt: "What do the two pillars behind The High Priestess most often suggest?", options: ["A military victory", "Duality and a threshold", "A legal contract", "Wealth and abundance"], answer: 1,
    explain: "The paired pillars (Boaz and Jachin in the tradition) suggest duality, and she guards the threshold between what is known and unknown." },
  { id: "chariot", prompt: "The black and white sphinxes pulling The Chariot represent:", options: ["Two lovers", "Opposing drives brought under one will", "Past and future lives", "Good and bad luck"], answer: 1,
    explain: "The card describes a discipline, not a war: divergent drives harmonised and directed by the will." },
  { id: "lovers", prompt: "Which statement about The Lovers is best?", options: ["It only ever means romance", "It is about choices of the heart and values, not only romance", "It predicts a wedding", "It always means betrayal"], answer: 1,
    explain: "The Lovers is about alignment and decisive choices that touch values, partnerships and career. It is not limited to romance." },
  { id: "hierophant", prompt: "The Hierophant most often points to:", options: ["Tradition, teaching and mentors", "Sudden collapse", "Solitude on a mountain", "Pure play and freedom"], answer: 0,
    explain: "The Hierophant is spiritual guidance, tradition and institutional wisdom, with two acolytes and crossed keys at his feet." },
  { id: "hermit", prompt: "What does The Hermit's lantern with its six-pointed star suggest?", options: ["A party to come", "Inner guidance gained through solitude", "A legal dispute", "A journey overseas"], answer: 1,
    explain: "The Hermit is introspection and soul-searching: a time-out to reflect before a pivotal choice." },
  { id: "wheel", prompt: "The Wheel of Fortune is chiefly about:", options: ["Cycles, turning points and change", "Fixed destiny that cannot change", "A single lucky win", "Complete rest"], answer: 0,
    explain: "The Wheel is cycles and turning points. What goes up comes down, so seize opportunities while the wheel is turning." },
  { id: "justice", prompt: "Justice holds which two objects?", options: ["A cup and a coin", "A sword and scales", "A lantern and staff", "Two keys"], answer: 1,
    explain: "The upright sword and balanced scales speak of truth, cause and effect, and accountability." },
  { id: "hanged", prompt: "The Hanged Man's serene face and halo point to:", options: ["Punishment", "A willing surrender and a new perspective", "A deadline", "Fear of heights"], answer: 1,
    explain: "The expression is the key: the pause is voluntary, and changing the angle of vision unlocks the feeling of being stuck." },
  { id: "death", prompt: "How should the Death card usually be introduced to a worried querent?", options: ["As a warning of physical death", "As major change, an ending and transformation", "As a card to remove from the reading", "As pure good luck"], answer: 1,
    explain: "Death signifies the end of a situation or cycle and rebirth, not physical death. Reassure the seeker straight away." },
  { id: "temperance", prompt: "Temperance's angel stands with one foot on land and one in water while pouring between two cups. This suggests:", options: ["Indecision", "Balance, moderation and blending of opposites", "Danger at sea", "Wealth"], answer: 1,
    explain: "Temperance is patience, synthesis and healing flow: finding harmonious balance amid extremes." },
  { id: "devil", prompt: "What detail on The Devil card shows that the figures are not truly trapped?", options: ["The chains are loose around their necks", "The torch is lit", "They are looking at the viewer", "The background is black"], answer: 0,
    explain: "The loose chains say that the trap is an illusion of powerlessness. Free will lets the seeker lift them off." },
  { id: "tower", prompt: "The Tower is best described as:", options: ["A permanent punishment", "A sudden upheaval that shatters false foundations", "A slow, gentle shift", "A sign of great wealth"], answer: 1,
    explain: "The Tower is intense but passes quickly, clearing space for the renewal of The Star." },
  { id: "star", prompt: "Which card follows The Tower and brings hope and healing?", options: ["The Moon", "The Star", "The Sun", "Judgement"], answer: 1,
    explain: "The Star pours water onto land and pool: post-upheaval healing, rebuilt trust and clear skies." },
  { id: "moon", prompt: "Which creatures appear beside the pool in The Moon?", options: ["A lion and an eagle", "A dog, a wolf and a crayfish", "A white horse and a child", "A sphinx and a jackal"], answer: 1,
    explain: "The domestic and the wild howl together while a crayfish emerges: the unconscious drives we do and do not recognise." },
  { id: "sun", prompt: "Which pairing belongs to The Sun?", options: ["A child on a white horse and sunflowers", "A skeleton knight and a banner", "A lantern and a staff", "Two cups and a rose"], answer: 0,
    explain: "The Sun is the highest card of joy and vitality: warmth, clarity and an unarmoured, gentle horse." },
  { id: "judgement", prompt: "Judgement is the card of:", options: ["Courtroom verdicts only", "Awakening, self-evaluation and a higher calling", "Fear and deception", "Solitude"], answer: 1,
    explain: "With the archangel's horn and figures rising from graves, it is a wake-up call to evaluate your life and step into the next evolution." },
  { id: "world", prompt: "What do the four figures in the corners of The World and The Wheel of Fortune share?", options: ["They are the four suits' kings", "They are a human or angel, an eagle, a bull and a lion, matched to the fixed signs", "They are the four seasons", "They are four deities of the sea"], answer: 1,
    explain: "Tradition links them with the four fixed zodiac signs (Aquarius, Scorpio, Taurus, Leo), the elements and the suits: a sign of wholeness." },
  { id: "phases", prompt: "In the three-phase map taught in this course, cards 0 to 8 describe:", options: ["Universal events and destiny", "The seeker: inner self, abilities and personal power", "Other people and external challenges", "Only the Minor Arcana"], answer: 1,
    explain: "Cards 0 to 8 are the Seeker, 9 to 16 are Other People and External Challenges, and 17 to 21 are Universal Events and Destiny." },
  { id: "rows", prompt: "In the three-rows-of-seven map, which row holds VIII to XIV?", options: ["Material and conscious initiation", "Psychological and moral equilibrium", "Spiritual liberation and transcendence", "The Fool's row"], answer: 1,
    explain: "Row 1 (I to VII) is material initiation, Row 2 (VIII to XIV) is psychological and moral equilibrium, and Row 3 (XV to XXI) is spiritual liberation." },
  { id: "grey", prompt: "Grey backgrounds and pillars (Hierophant, Justice, Temperance, The Hanged Man) usually warn that:", options: ["The outcome rests on the seeker's choices", "Disaster is certain", "Wealth is coming", "The card is reversed"], answer: 0,
    explain: "Grey is neutrality and crossroads: balance awaiting resolution, with nothing yet decided." },
  { id: "majors-in-spread", prompt: "Four or more Major Arcana in a ten-card spread suggests:", options: ["A disaster", "The reading is invalid", "A period of significance, or simply a very large question", "That you must reshuffle"], answer: 2,
    explain: "Large themes are not always large events. No Majors at all is equally ordinary and suggests a more everyday conversation." },
  { id: "fool-journey", prompt: "How should the Fool's Journey be described?", options: ["An ancient initiation doctrine", "A modern interpretive device that helps you remember the cards", "The true order of the cards", "A Marseille rule"], answer: 1,
    explain: "It is a lovely framework, developed by twentieth-century writers, and may be used as a map or set aside." },
  { id: "reversals", prompt: "What does this course recommend about reversals when you are starting out?", options: ["Use them from day one", "Learn the upright meanings thoroughly first", "Never use them", "Use them only for Minor cards"], answer: 1,
    explain: "Reversals are a recent popularisation, and many professionals read upright only. Master upright first." },
  { id: "clarify", prompt: "A multifaceted card (such as The Lovers or Judgement) lands in a confusing position. What is a helpful move?", options: ["Ignore it", "Draw a clarifying card before and after it to anchor the storyline", "Swap it for another card", "Tell the querent it is bad luck"], answer: 1,
    explain: "A clarifying card either side gives the confusing card a story to sit in." },
  { id: "health", prompt: "A querent asks a health question. What is the right response?", options: ["Diagnose from the cards", "Encourage a second opinion from healthcare professionals", "Promise a cure", "Refuse to read for them again"], answer: 1,
    explain: "Readers are compassionate counsellors, not medical diagnosticians. Cards can be a mirror, never a diagnosis." },
];

export const QUIZ_PASSING_SCORE = 70;
