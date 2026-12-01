/** Kid-safe preset phrases. No free-text chat. Same cooldown as emotes. */
export const PHRASES = [
  { id: 'explore', em: '🌼', text: "Let's explore!" },
  { id: 'look', em: '👀', text: 'Look at this!' },
  { id: 'pretty', em: '🌸', text: 'This is pretty!' },
  { id: 'race', em: '🏁', text: 'Race you!' },
  { id: 'hungry', em: '🍯', text: "I'm hungry!" },
  { id: 'home', em: '🏡', text: 'See you at home!' },
];

const BY_ID = Object.fromEntries(PHRASES.map(p => [p.id, p]));
export function phraseOf(id) { return BY_ID[id] || null; }
