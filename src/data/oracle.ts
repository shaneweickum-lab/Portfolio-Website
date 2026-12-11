export interface MajorArcanum { number: number; name: string; keywords: string[]; meaning: string }
export interface Rune { glyph: string; name: string; sound: string; meaning: string; keywords: string[]; reflection: string }

export const MAJOR_ARCANA: MajorArcanum[] = [
  { number: 0, name: "The Fool", keywords: ["beginnings", "trust", "the leap"], meaning: "A new path opens. Step forward with openness; you do not need the whole map to begin." },
  { number: 1, name: "The Magician", keywords: ["will", "skill", "manifestation"], meaning: "You already hold the tools you need. Gather your focus and act with intention." },
  { number: 2, name: "The High Priestess", keywords: ["intuition", "mystery", "inner knowing"], meaning: "Listen beneath the noise. What you are seeking is already stirring within you." },
  { number: 3, name: "The Empress", keywords: ["abundance", "nurture", "creativity"], meaning: "Tend what you love and it will flourish. Allow yourself to receive as well as give." },
  { number: 4, name: "The Emperor", keywords: ["structure", "authority", "stability"], meaning: "Build a steady foundation. Clear boundaries and disciplined care create safety." },
  { number: 5, name: "The Hierophant", keywords: ["tradition", "teaching", "guidance"], meaning: "Seek wisdom from lineage and mentors, then decide what you will carry forward." },
  { number: 6, name: "The Lovers", keywords: ["union", "choice", "alignment"], meaning: "A meaningful choice asks you to align your actions with your deepest values." },
  { number: 7, name: "The Chariot", keywords: ["determination", "momentum", "mastery"], meaning: "Hold the reins of opposing forces and move forward with clear direction." },
  { number: 8, name: "Strength", keywords: ["courage", "compassion", "patience"], meaning: "True strength is gentle. Meet fear with a steady heart rather than force." },
  { number: 9, name: "The Hermit", keywords: ["solitude", "reflection", "inner light"], meaning: "Withdraw to hear yourself. Your own lantern is enough to light the next step." },
  { number: 10, name: "Wheel of Fortune", keywords: ["cycles", "change", "destiny"], meaning: "Everything turns. Meet change with flexibility and trust in the larger pattern." },
  { number: 11, name: "Justice", keywords: ["truth", "balance", "accountability"], meaning: "Look honestly at cause and effect. Fairness begins with your own clear seeing." },
  { number: 12, name: "The Hanged Man", keywords: ["surrender", "new perspective", "pause"], meaning: "Pause and let go of the struggle. A reversed view reveals what effort could not." },
  { number: 13, name: "Death", keywords: ["endings", "transformation", "release"], meaning: "Something is complete. Release it with gratitude to make room for what comes next." },
  { number: 14, name: "Temperance", keywords: ["balance", "moderation", "alchemy"], meaning: "Blend opposites patiently. Slow, measured integration brings lasting harmony." },
  { number: 15, name: "The Devil", keywords: ["attachment", "shadow", "liberation"], meaning: "Notice what binds you. The chains are looser than they appear, and you may set them down." },
  { number: 16, name: "The Tower", keywords: ["upheaval", "revelation", "rebuilding"], meaning: "False structures fall so truth can stand. Clearing the rubble makes space to rebuild." },
  { number: 17, name: "The Star", keywords: ["hope", "renewal", "serenity"], meaning: "After the storm, healing begins. Let yourself be restored and trust the quiet light." },
  { number: 18, name: "The Moon", keywords: ["illusion", "dreams", "the unconscious"], meaning: "Not all is as it seems. Move gently and attend to dreams, feelings and intuition." },
  { number: 19, name: "The Sun", keywords: ["joy", "vitality", "clarity"], meaning: "Warmth and clarity return. Celebrate what is good and let yourself be seen." },
  { number: 20, name: "Judgement", keywords: ["awakening", "reckoning", "calling"], meaning: "A call arrives. Forgive the past, and answer the version of you that is waking." },
  { number: 21, name: "The World", keywords: ["completion", "wholeness", "integration"], meaning: "A cycle completes in wholeness. Honor how far you have come before the next begins." },
];

export const RUNES: Rune[] = [
  { glyph: "ᚠ", name: "Fehu", sound: "F", meaning: "Wealth, livestock, energy of exchange", keywords: ["abundance", "flow"], reflection: "What do you value, and how freely does it move through your life?" },
  { glyph: "ᚢ", name: "Uruz", sound: "U", meaning: "The aurochs: raw strength and vitality", keywords: ["strength", "health"], reflection: "Where is your untamed strength asking to be used well?" },
  { glyph: "ᚦ", name: "Thurisaz", sound: "Th", meaning: "The thorn: a gateway and a guarded threshold", keywords: ["defense", "threshold"], reflection: "What boundary needs a firm, conscious guard?" },
  { glyph: "ᚨ", name: "Ansuz", sound: "A", meaning: "The mouth of the gods: message and inspiration", keywords: ["message", "wisdom"], reflection: "What message is trying to reach you right now?" },
  { glyph: "ᚱ", name: "Raidho", sound: "R", meaning: "The ride: journey and rightful order", keywords: ["journey", "rhythm"], reflection: "Is your pace in tune with the road you are on?" },
  { glyph: "ᚲ", name: "Kenaz", sound: "K", meaning: "The torch: knowledge and creative fire", keywords: ["insight", "craft"], reflection: "What is illuminated when you bring light to it?" },
  { glyph: "ᚷ", name: "Gebo", sound: "G", meaning: "The gift: exchange and reciprocity", keywords: ["gift", "balance"], reflection: "Where can you give, or receive, with an open hand?" },
  { glyph: "ᚹ", name: "Wunjo", sound: "W", meaning: "Joy: harmony and belonging", keywords: ["joy", "fellowship"], reflection: "What brings you plain, uncomplicated gladness?" },
  { glyph: "ᚺ", name: "Hagalaz", sound: "H", meaning: "Hail: disruption that clears the ground", keywords: ["disruption", "release"], reflection: "What upheaval might actually be a clearing?" },
  { glyph: "ᚾ", name: "Nauthiz", sound: "N", meaning: "Need: constraint and the fire of necessity", keywords: ["need", "endurance"], reflection: "What is your real need beneath the pressure?" },
  { glyph: "ᛁ", name: "Isa", sound: "I", meaning: "Ice: stillness and a held pause", keywords: ["stillness", "patience"], reflection: "What is asking you to wait rather than push?" },
  { glyph: "ᛃ", name: "Jera", sound: "J / Y", meaning: "The year: harvest earned in its season", keywords: ["harvest", "cycles"], reflection: "What are you now ready to reap from earlier effort?" },
  { glyph: "ᛇ", name: "Eihwaz", sound: "Ei", meaning: "The yew: endurance and the axis between worlds", keywords: ["endurance", "resilience"], reflection: "What in you remains rooted through every season?" },
  { glyph: "ᛈ", name: "Perthro", sound: "P", meaning: "The lot cup: mystery, fate and chance", keywords: ["mystery", "fate"], reflection: "What can you let remain unknown for now?" },
  { glyph: "ᛉ", name: "Algiz", sound: "Z", meaning: "Elk-sedge: protection and higher connection", keywords: ["protection", "guard"], reflection: "What shelters you, and what do you shelter?" },
  { glyph: "ᛊ", name: "Sowilo", sound: "S", meaning: "The sun: success, wholeness and guidance", keywords: ["vitality", "victory"], reflection: "Where is your clearest light pointing you?" },
  { glyph: "ᛏ", name: "Tiwaz", sound: "T", meaning: "Tyr: justice, honor and sacrifice for the right", keywords: ["honor", "justice"], reflection: "What is the honorable thing, even if it costs you?" },
  { glyph: "ᛒ", name: "Berkano", sound: "B", meaning: "The birch: growth, renewal and nurture", keywords: ["growth", "renewal"], reflection: "What new thing in your life needs gentle tending?" },
  { glyph: "ᛖ", name: "Ehwaz", sound: "E", meaning: "The horse: trust, partnership and progress", keywords: ["partnership", "trust"], reflection: "Who or what moves with you in step?" },
  { glyph: "ᛗ", name: "Mannaz", sound: "M", meaning: "Humankind: the self within community", keywords: ["self", "community"], reflection: "How do you show up for others, and for yourself?" },
  { glyph: "ᛚ", name: "Laguz", sound: "L", meaning: "Water: flow, intuition and the deep", keywords: ["flow", "intuition"], reflection: "What changes if you stop resisting the current?" },
  { glyph: "ᛜ", name: "Ingwaz", sound: "Ng", meaning: "Ing: a seed stored, potential ripening", keywords: ["potential", "gestation"], reflection: "What is quietly gathering strength within you?" },
  { glyph: "ᛞ", name: "Dagaz", sound: "D", meaning: "Day: breakthrough and dawn", keywords: ["breakthrough", "awakening"], reflection: "What new day is beginning for you?" },
  { glyph: "ᛟ", name: "Othala", sound: "O", meaning: "Inheritance: home, heritage and what is truly yours", keywords: ["heritage", "home"], reflection: "What do you inherit, and what will you pass on?" },
];

/** Stable pick for a given local calendar day so "today's card" doesn't change on refresh. */
export function dailyIndex(length: number, salt = 0, date = new Date()): number {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${salt}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % length;
}
