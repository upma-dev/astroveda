/**
 * What the chart says about the future partner, from the traditional reading of the 7th house: its sign, a planet
 * sitting in it, and its lord. Without a time and place of birth the 7th is counted from the Moon sign.
 */
import { SIGNS } from './jyotish.js';
import { SIGN_HI, SIGN_LORD } from './kundli.js';

// by sign: how the person looks (for the artist) and what they are like (shown to the user)
const SIGN = [
  ['an athletic build, a sharp jawline, lively eyes', 'energetic, direct and confident'],
  ['a soft rounded face, large calm eyes, thick hair', 'steady, loving and fond of beautiful things'],
  ['a slim build, an expressive face, bright curious eyes', 'witty, talkative and quick to learn'],
  ['a round face, gentle eyes, a warm smile', 'caring, emotional and close to family'],
  ['a broad forehead, a proud posture, full wavy hair', 'generous, dignified and warm-hearted'],
  ['neat features, a slender build, a thoughtful look', 'practical, organised and thoughtful'],
  ['balanced symmetrical features, a graceful smile', 'charming, fair and easy to get along with'],
  ['deep intense eyes, defined eyebrows', 'loyal, private and passionate'],
  ['a tall build, an open cheerful face', 'optimistic, honest and fond of learning and travel'],
  ['defined cheekbones, a lean build, a composed expression', 'disciplined, ambitious and dependable'],
  ['distinctive features, a tall slim build, a calm gaze', 'independent, original and friendly'],
  ['dreamy eyes, soft features, a gentle expression', 'kind, imaginative and spiritual'],
];
const PLANET = {
  Sun: ['a dignified, confident bearing', 'respected and principled'],
  Moon: ['a fair glowing complexion and soft eyes', 'sensitive and nurturing'],
  Mars: ['a fit, firm physique', 'brave and action-loving'],
  Mercury: ['a youthful face and a playful smile', 'clever and good with words'],
  Jupiter: ['a kind, full face and a serene expression', 'wise and supportive'],
  Venus: ['very attractive features and stylish grooming', 'romantic and artistic'],
  Saturn: ['a mature, serious expression and a tall lean frame', 'patient and responsible'],
  Rahu: ['a striking, unconventional style', 'unusual and ambitious'],
  Ketu: ['a simple understated look', 'quiet and intuitive'],
};

/** `k` from buildKundli. Returns { traits: rows for the screen, look: words for the picture }. */
export function partnerTraits(k) {
  const fromMoon = !k.lagna;
  const base = fromMoon ? SIGNS.indexOf(k.moonSign.sign) : k.lagna.signNo - 1;
  const seventh = (base + 6) % 12;
  const lord = SIGN_LORD[seventh];
  const sitting = k.planets.filter((p) => p.signNo === seventh + 1).map((p) => p.name);
  const ruling = sitting[0] || lord;
  return {
    traits: [
      { label: '7th house (marriage)', value: `${SIGNS[seventh]} (${SIGN_HI[seventh]})${fromMoon ? ', counted from the Moon sign' : ''}` },
      { label: 'Lord of the 7th', value: lord },
      ...(sitting.length ? [{ label: 'Planets in the 7th', value: sitting.join(', ') }] : []),
      { label: 'Nature', value: `${SIGN[seventh][1]}; ${PLANET[ruling][1]}` },
    ],
    look: `${SIGN[seventh][0]}, ${PLANET[ruling][0]}`,
  };
}
