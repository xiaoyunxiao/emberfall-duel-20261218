// Emberfall Duel — the card pool. Four suits (Ember, Tide, Thorn, Star),
// creatures with attack/health, and spells that fire the moment they are played.

export const SUITS = {
  ember: { label: "Ember", glyph: "♨" },
  tide: { label: "Tide", glyph: "≈" },
  thorn: { label: "Thorn", glyph: "♣" },
  star: { label: "Star", glyph: "✦" },
};

// kind: "creature" (atk/hp, optional guard/rush) or "spell" (effect + amount).
export const CARD_POOL = [
  { id: "ember-fox", name: "Ember Fox", suit: "ember", cost: 1, kind: "creature", atk: 2, hp: 1, art: "🦊", text: "<b>Rush.</b> Darts in before the ash settles.", rush: true },
  { id: "cinder-sprite", name: "Cinder Sprite", suit: "ember", cost: 1, kind: "creature", atk: 1, hp: 2, art: "✺", text: "A coal that learned to giggle." },
  { id: "hearth-golem", name: "Hearth Golem", suit: "ember", cost: 4, kind: "creature", atk: 3, hp: 6, art: "♜", text: "<b>Guard.</b> Built from the first fireplace.", guard: true },
  { id: "ash-phoenix", name: "Ash Phoenix", suit: "ember", cost: 6, kind: "creature", atk: 6, hp: 5, art: "🕊", text: "<b>Rush.</b> Every ending is a beginning.", rush: true },
  { id: "spark-bolt", name: "Spark Bolt", suit: "ember", cost: 2, kind: "spell", effect: "damage-enemy-hero", amount: 3, art: "⚡", text: "Deal <b>3 damage</b> to the Ash Warden." },
  { id: "kindle", name: "Kindle", suit: "ember", cost: 1, kind: "spell", effect: "draw", amount: 2, art: "♨", text: "Draw <b>2 cards</b>." },

  { id: "tide-serpent", name: "Tide Serpent", suit: "tide", cost: 3, kind: "creature", atk: 3, hp: 4, art: "🐍", text: "It counts ships the way you count sheep." },
  { id: "pearl-turtle", name: "Pearl Turtle", suit: "tide", cost: 2, kind: "creature", atk: 1, hp: 5, art: "🐢", text: "<b>Guard.</b> Slow, certain, unbothered.", guard: true },
  { id: "mist-rogue", name: "Mist Rogue", suit: "tide", cost: 2, kind: "creature", atk: 3, hp: 2, art: "☾", text: "<b>Rush.</b> Gone before the fog lifts.", rush: true },
  { id: "deep-leviathan", name: "Deep Leviathan", suit: "tide", cost: 7, kind: "creature", atk: 7, hp: 8, art: "🐙", text: "The tide keeps its oldest promise." },
  { id: "healing-rain", name: "Healing Rain", suit: "tide", cost: 2, kind: "spell", effect: "heal-hero", amount: 5, art: "☔", text: "Restore <b>5 life</b> to your hearth." },
  { id: "frost-shard", name: "Frost Shard", suit: "tide", cost: 3, kind: "spell", effect: "damage-weakest-enemy", amount: 4, art: "❄", text: "Deal <b>4 damage</b> to the weakest enemy creature." },

  { id: "thorn-wolf", name: "Thorn Wolf", suit: "thorn", cost: 2, kind: "creature", atk: 3, hp: 2, art: "🐺", text: "It hunts by the smell of rain." },
  { id: "briar-bear", name: "Briar Bear", suit: "thorn", cost: 5, kind: "creature", atk: 5, hp: 6, art: "🐻", text: "Do not knock on the bramble door." },
  { id: "acorn-scout", name: "Acorn Scout", suit: "thorn", cost: 1, kind: "creature", atk: 1, hp: 1, art: "🌰", text: "<b>Rush.</b> Small map, big courage.", rush: true },
  { id: "elder-treant", name: "Elder Treant", suit: "thorn", cost: 6, kind: "creature", atk: 4, hp: 9, art: "🌳", text: "<b>Guard.</b> It remembers every winter.", guard: true },
  { id: "wild-growth", name: "Wild Growth", suit: "thorn", cost: 2, kind: "spell", effect: "buff-board", amount: 1, art: "🌿", text: "Your creatures gain <b>+1/+1</b>." },
  { id: "thorn-volley", name: "Thorn Volley", suit: "thorn", cost: 4, kind: "spell", effect: "damage-all-enemies", amount: 2, art: "✿", text: "Deal <b>2 damage</b> to all enemy creatures." },

  { id: "star-owl", name: "Star Owl", suit: "star", cost: 2, kind: "creature", atk: 2, hp: 3, art: "🦉", text: "It reads the sky like a newspaper." },
  { id: "comet-knight", name: "Comet Knight", suit: "star", cost: 4, kind: "creature", atk: 4, hp: 4, art: "♞", text: "<b>Rush.</b> Arrives exactly when needed.", rush: true },
  { id: "moon-priestess", name: "Moon Priestess", suit: "star", cost: 3, kind: "creature", atk: 2, hp: 5, art: "☽", text: "<b>Guard.</b> Her lantern never flickers.", guard: true },
  { id: "void-dragon", name: "Void Dragon", suit: "star", cost: 8, kind: "creature", atk: 8, hp: 8, art: "🐉", text: "It hoards fallen constellations." },
  { id: "nova-burst", name: "Nova Burst", suit: "star", cost: 5, kind: "spell", effect: "damage-enemy-hero", amount: 5, art: "✦", text: "Deal <b>5 damage</b> to the Ash Warden." },
  { id: "second-dawn", name: "Second Dawn", suit: "star", cost: 3, kind: "spell", effect: "heal-and-draw", amount: 3, art: "☀", text: "Restore <b>3 life</b> and draw <b>1 card</b>." },
];

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}

// A 24-card deck: one of every card, so each duel tells a different story.
export function buildDeck(rng) {
  const deck = CARD_POOL.map((c) => ({ ...c, uid: Math.floor(rng() * 1e9) }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Deterministic RNG for screenshot scenes (?seed=) and repeatable duels.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
