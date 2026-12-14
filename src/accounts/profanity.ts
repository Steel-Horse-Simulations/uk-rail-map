// Words not allowed anywhere inside a username. The same pattern is written into
// firestore.rules (a test keeps them in step), so it cannot be got round.
const WORDS = [
  'fuck', 'fuk', 'shit', 'cunt', 'wank', 'bollock', 'twat', 'prick', 'dick', 'cock', 'pussy', 'bitch', 'bastard',
  'arsehole', 'asshole', 'piss', 'tits', 'whore', 'slut', 'porn', 'penis', 'vagina', 'rapist', 'paedo', 'pedophile',
  'nigger', 'nigga', 'faggot', 'retard', 'spastic', 'paki', 'nazi', 'hitler', 'knobhead', 'tosser',
];

// Numbers commonly typed in place of letters.
const SWAPS: Record<string, string> = { a: 'a4', e: 'e3', i: 'i1l', l: 'l1', o: 'o0', s: 's5', t: 't7' };

/** Matches any of the words, with letters doubled, swapped for numbers or split by underscores. */
export const PROFANITY = `.*(${WORDS.map((word) => [...word].map((c) => `${SWAPS[c] ? `[${SWAPS[c]}]` : c}+`).join('_*')).join('|')}).*`;

const matcher = new RegExp(`^${PROFANITY}$`);
export const rude = (username: string) => matcher.test(username.toLowerCase());
