/**
 * Til Vichar: the traditional (Samudrik Shastra) meaning of a mole by its place. Fixed text, no API.
 * A string means the same for everyone; { m, f } differs for men and women (right side favours men, left side women).
 */
const AREAS = {
  Face: [
    ['Centre of the forehead', 'Hard work brings success, respect and a strong mind.'],
    ['Right side of the forehead', { m: 'Growth in wealth and good standing at work.', f: 'Gains come after patient effort; spend with care.' }],
    ['Left side of the forehead', { m: 'Money is earned through struggle; saving helps.', f: 'Good fortune, respect and a comfortable home.' }],
    ['Between the eyebrows', 'Leadership, sharp thinking and the chance to rise high.'],
    ['Right eyebrow', { m: 'A happy married life and support from the partner.', f: 'A strong will; success through your own efforts.' }],
    ['Left eyebrow', { m: 'Ups and downs with money; plan before big decisions.', f: 'A happy married life and support from the partner.' }],
    ['Right eye or eyelid', { m: 'Luck with money and a warm bond with the partner.', f: 'A careful, thoughtful nature.' }],
    ['Left eye or eyelid', { m: 'A thoughtful nature; guard against needless worry.', f: 'Luck with money and a warm bond with the partner.' }],
    ['Nose', 'A disciplined, talented person who enjoys travel and variety.'],
    ['Right cheek', { m: 'Prosperity and a happy family life.', f: 'A sensitive nature; progress comes steadily.' }],
    ['Left cheek', { m: 'Expenses run high; a simple life brings peace.', f: 'Prosperity and a happy family life.' }],
    ['Upper lip', 'A loving nature, good speech and a liking for good food.'],
    ['Lower lip', 'Focus and interest in study or a chosen field.'],
    ['Chin', 'A firm, independent nature that others find a little reserved.'],
    ['Ear', 'Sharp mind, long-sightedness and comforts in life.'],
  ],
  'Neck & body': [
    ['Front of the neck', 'A sweet voice, artistic talent and unexpected gains.'],
    ['Back of the neck', 'A quick temper; patience brings better results.'],
    ['Right shoulder', { m: 'Courage and success through determination.', f: 'Responsibility is handled well.' }],
    ['Left shoulder', { m: 'A stubborn streak; teamwork helps.', f: 'Good fortune and courage.' }],
    ['Right side of the chest', { m: 'Wealth and a good life partner.', f: 'Hard work before comfort.' }],
    ['Left side of the chest', { m: 'A restless heart; steadiness pays off.', f: 'Affection and happiness in family life.' }],
    ['Back', 'A broad-minded person who carries others along; earns and spends freely.'],
    ['Stomach', 'A lover of good food who should build a habit of saving.'],
    ['Near the navel', 'Comfort, abundance and a cheerful life.'],
    ['Waist', 'A life with some ups and downs, met with calm.'],
  ],
  'Arms & hands': [
    ['Right arm', { m: 'Respect, intelligence and capability.', f: 'Skill and a helpful nature.' }],
    ['Left arm', { m: 'Progress through persistence.', f: 'Respect, intelligence and comforts.' }],
    ['Right palm', { m: 'Strength in earning and holding money.', f: 'Money comes, but saving needs attention.' }],
    ['Left palm', { m: 'Spending is high; keep a budget.', f: 'Strength in earning and holding money.' }],
    ['Wrist', 'A creative, resourceful person.'],
    ['Thumb', 'A practical, fair and hard-working nature.'],
    ['Index finger', 'Ambition and a wish to lead.'],
    ['Middle finger', 'A peaceful, comfortable life.'],
    ['Ring finger', 'Knowledge, fame and recognition.'],
    ['Little finger', 'A talent for business and communication.'],
  ],
  'Legs & feet': [
    ['Right thigh', { m: 'Courage and success in ventures.', f: 'A capable person who manages a home well.' }],
    ['Left thigh', { m: 'Effort is needed before results.', f: 'Comforts and good support from others.' }],
    ['Knee', 'A simple, friendly nature; success through steady work.'],
    ['Calf', 'An active person who likes movement and change.'],
    ['Ankle', 'A careful, self-reliant nature.'],
    ['Top of the foot', 'Travel, often far from home.'],
    ['Sole of the foot', 'Travel to distant places and new experiences.'],
  ],
}

/** The same, as rows that can be edited and saved: { place, male, female }. */
export const DEFAULT_MOLES = {
  areas: Object.entries(AREAS).map(([name, spots]) => ({ name, spots: spots.map(([place, t]) => ({ place, male: typeof t === 'string' ? t : t.m, female: typeof t === 'string' ? t : t.f })) })),
  note: 'These are traditional beliefs, not certainties. A mole that changes size, shape or colour, itches or bleeds should be shown to a doctor.',
}
