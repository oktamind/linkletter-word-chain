// Linkletter — every tunable number in one place, so the rules on the
// how-to screen and the code can never drift apart.
export const CONFIG = {
  rackSize: 12, // tiles on the tray
  startSeconds: 90, // clock at the start of a round
  bonusSeconds: 3, // time earned per forged word
  maxSeconds: 120, // the clock never grows past this
  minWordLength: 3, // words shorter than this are not words here
  chainStepBonus: 5, // extra points per link already in the chain
  chainBonusCap: 50, // ...up to this many bonus points, so scores stay sane
  goldenMultiplier: 2, // a word that uses the golden tile scores double
  shuffleCostSeconds: 0, // shuffling the rack is free; it only re-deals letters
};

// Scrabble-style letter frequencies for refilling the rack: common letters
// show up often, rare letters (Q, J, Z, X) almost never strand a player.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

// Colours shared by the DOM renderer (kept here so render.js never hardcodes them).
export const COLORS = {
  gold: '#d97706',
  green: '#15803d',
  red: '#b91c1c',
};
