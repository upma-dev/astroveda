/** English twin of milanText.js: the long Kundli Milan reading. Same shape, written directly in English. */
const tier = (got, max) => (got >= max * 0.75 ? 2 : got >= max * 0.4 ? 1 : 0);

export const LIFE_AREA = { varna: 'Work', vashya: 'Dominance', tara: 'Fortune', yoni: 'Mindset', maitri: 'Compatibility', gana: 'Nature', bhakoot: 'Love', nadi: 'Health' };

export const KOOTA_TITLE = {
  varna: 'Varna (Work)', vashya: 'Vashya (Dominance)', tara: 'Tara (Fortune)', yoni: 'Yoni (Mindset)',
  maitri: 'Graha Maitri (Compatibility)', gana: 'Gana (Nature)', bhakoot: 'Bhakoot (Love)', nadi: 'Nadi (Health)',
};

export const KOOTA_ABOUT = {
  varna: 'Varna Koota (1 point) looks at the spiritual development, ego and working temperament of the two partners. It is taken from the Moon sign and divides people into Brahmin, Kshatriya, Vaishya and Shudra.',
  vashya: 'Vashya Koota (2 points) shows who can influence and understand whom in a marriage: mutual attraction, control and harmony between the two.',
  tara: 'Tara Koota (3 points) compares the birth nakshatras to see how the fortune, health and obstacles of the two partners work together.',
  yoni: 'Yoni Koota (4 points) shows mental, natural and physical compatibility. Every nakshatra has a symbolic animal, and the nature of the two animals suggests how warm and easy the relationship will be.',
  maitri: 'Graha Maitri Koota (5 points) checks the friendship between the lords of the two Moon signs. It is the main basis of mental understanding, similar thinking, love and friendship.',
  gana: 'Gana Koota (6 points) places each partner’s basic nature in Deva (divine), Manushya (human) or Rakshasa (fierce). It affects day-to-day harmony directly.',
  bhakoot: 'Bhakoot Koota (7 points) looks at the distance between the two Moon signs. It indicates love, family happiness, financial prosperity and overall well-being.',
  nadi: 'Nadi Koota (8 points) carries the most points. It compares the Nadi (Adi, Madhya, Antya) of both partners to judge health, vitality and the happiness of children.',
};

const T = {
  varna: [
    (x) => `${x.b} is ${x.bv} and ${x.g} is ${x.gv} by Varna. The expected match is not formed here, so thinking, ego and ways of working may sometimes clash. Both should respect each other’s opinion and let go of stubbornness over small things. Open conversation easily removes this gap.`,
    (x) => `${x.b} is ${x.bv} and ${x.g} is ${x.gv} by Varna. Your working temperament and level of maturity go well together. You will understand each other’s goals and share life’s responsibilities. This points to a relationship of mutual respect and support.`,
    (x) => `${x.b} is ${x.bv} and ${x.g} is ${x.gv} by Varna. Your working temperament and level of maturity go well together. You will understand each other’s goals and share life’s responsibilities. This points to a relationship of mutual respect and support.`,
  ],
  vashya: [
    (x) => `${x.b} is ${x.bv} and ${x.g} is ${x.gv} by Vashya. Influence and attraction between you are on the lower side, so there may be a tug of war while taking decisions. When both talk as equals and neither imposes their view, the relationship stays smooth.`,
    (x) => `${x.b} is ${x.bv} and ${x.g} is ${x.gv} by Vashya. You understand each other and know when to give way. One side may sometimes have a little more influence, but mutual understanding will keep the balance.`,
    (x) => `${x.b} is ${x.bv} and ${x.g} is ${x.gv} by Vashya. Influence and attraction between you are very good. You will sense each other’s feelings without words, take household decisions together and keep a deep bond.`,
  ],
  tara: [
    (x) => `${x.b}’s nakshatra is ${x.bv} and ${x.g}’s is ${x.gv}. Few points are scored in Tara, which shows some ups and downs in fortune and health. In the early years of marriage some work may be delayed or small health issues may appear. If you stand by each other, this period passes easily. Charity on Thursdays and chanting the mantra of the nakshatra lord help.`,
    (x) => `${x.b}’s nakshatra is ${x.bv} and ${x.g}’s is ${x.gv}. Tara gives a moderate match. Fortune will mostly support you, but some tasks will need effort and patience. Caring for each other and a regular routine will keep health good.`,
    (x) => `${x.b}’s nakshatra is ${x.bv} and ${x.g}’s is ${x.gv}. Tara matches fully or almost fully. After marriage your fortunes will strengthen each other, the family will find chances to grow and health is generally good. This is a very auspicious sign for luck.`,
  ],
  yoni: [
    (x) => `${x.b}’s Yoni is ${x.bv} and ${x.g}’s is ${x.gv}. Your natural tendencies differ, so closeness and interests may feel different at times. Knowing each other’s likes and dislikes, spending time together and speaking openly about feelings will reduce this distance.`,
    (x) => `${x.b}’s Yoni is ${x.bv} and ${x.g}’s is ${x.gv}. Your natural compatibility is average to good. There will be warmth in the relationship; only a difference of interests may come up now and then, which can be handled with understanding.`,
    (x) => `${x.b}’s Yoni is ${x.bv} and ${x.g}’s is ${x.gv}. Your mental and physical compatibility is very good. Mutual attraction, closeness and ease will keep married life sweet and satisfying.`,
  ],
  maitri: [
    (x) => `The lord of ${x.b}’s Moon sign is ${x.bv} and of ${x.g}’s is ${x.gv}. The two planets are not friendly, so thinking and priorities may differ. Small things can grow big, so say what you feel at that moment instead of keeping it inside. With patience and talk, the mental bond builds slowly.`,
    (x) => `The lord of ${x.b}’s Moon sign is ${x.bv} and of ${x.g}’s is ${x.gv}. The friendship between the two planets is average. You will agree on most things; opinions may differ on a few topics, but this will not weaken the relationship.`,
    (x) => `The lord of ${x.b}’s Moon sign is ${x.bv} and of ${x.g}’s is ${x.gv}. The two planets are friends, so thoughts, feelings and life goals match deeply. You can become each other’s best friend. This is a strong sign of a long, loving and trustworthy partnership.`,
  ],
  gana: [
    (x) => `${x.b} belongs to the ${x.bv} Gana and ${x.g} to the ${x.gv} Gana. Your basic natures differ, so habits about food, routine and behaviour may cause disagreements. If one stays calm and patient and the other puts their point gently, harmony comes. Respect and understanding can handle the difference.`,
    (x) => `${x.b} belongs to the ${x.bv} Gana and ${x.g} to the ${x.gv} Gana. There is a good deal of match in nature. Some habits will differ, but a little compromise keeps life smooth. Your pair will earn respect in family and society.`,
    (x) => `${x.b} belongs to the ${x.bv} Gana and ${x.g} to the ${x.gv} Gana. Your nature and behaviour match closely, so there will be less friction and more cooperation in daily life. You will accept each other’s habits easily and keep peace at home.`,
  ],
  bhakoot: [
    (x) => `${x.b}’s Moon sign is ${x.bv} and ${x.g}’s is ${x.gv}. No points were scored in Bhakoot, which is called Bhakoot Dosha. Family happiness, financial stability and love may see some ups and downs. If the sign lords are friends, or there is no Nadi Dosha, its effect reduces a lot. A shanti puja and advice from an experienced astrologer will help.`,
    (x) => `${x.b}’s Moon sign is ${x.bv} and ${x.g}’s is ${x.gv}. Bhakoot matches fully, so deep love, financial progress and family happiness are indicated.`,
    (x) => `${x.b}’s Moon sign is ${x.bv} and ${x.g}’s is ${x.gv}. All 7 points of Bhakoot are scored. This is very auspicious for love, family and prosperity. Your bond will be deep, the family will be happy and together you will grow financially too.`,
  ],
  nadi: [
    (x) => `${x.b}’s Nadi is ${x.bv} and ${x.g}’s is ${x.gv}. Both have the same Nadi; this is Nadi Dosha and 0 points are scored. Traditionally it calls for care in matters of health and children. If the nakshatras or sign lords of the two are different, the dosha is cancelled (parihara). Before marriage show both complete charts to an experienced astrologer and get a health check-up.`,
    (x) => `${x.b}’s Nadi is ${x.bv} and ${x.g}’s is ${x.gv}.`,
    (x) => `${x.b}’s Nadi is ${x.bv} and ${x.g}’s is ${x.gv}. The two Nadis are different, so all 8 points are scored. This is very good for health, vitality and the happiness of children. Your life forces will complement each other and the growth of the family will be happy. A full score here is considered most auspicious.`,
  ],
};

export function explain(r, { b, g, val }) {
  return T[r.key][tier(r.got, r.max)]({ b, g, bv: val(r.boy), gv: val(r.girl), got: r.got, max: r.max });
}

export const SUMMARY = {
  excellent: 'This is an excellent match. Nature, health, fortune and the minds of the two partners agree well. The couple can face life’s challenges together easily and keep peace and happiness in the family.',
  veryGood: 'This is a good and auspicious match. Most areas are in harmony. Where fewer points were scored, a little understanding and talk will keep life happy.',
  average: 'This is an acceptable (average) match. Some areas of life go well and some need effort. Mutual trust, patience and open conversation will make the bond strong. Read the suggestions above for the kootas with low points.',
  low: 'The points are below 18, so do not decide on the guna score alone. Have both complete charts (dasha, planetary positions, the seventh house and Mangal Dosha) checked by an experienced astrologer. Other auspicious yogas can make up for low points.',
};

export const TIPS = [
  'Before marriage, both families should speak openly and state their expectations clearly.',
  'Settle small disagreements the same day; keeping things inside creates distance.',
  'Guna matching is only one basis. The seventh house, its lord, Venus, Jupiter and the running dasha should also be studied.',
  'Fixing the wedding at an auspicious muhurta and taking the blessings of elders is considered favourable.',
];

export const L = {
  group: 'Score details by life area', cols: ['Koota', 'Maximum', 'Obtained', 'Area of life'], suffix: 'Explanation',
  verdict: ['Excellent match', 'Very good match', 'Acceptable (average) match', 'Low points: take care'],
  line: (name, got, max) => `${name} Koota: ${got} / ${max} points`,
  mangalHead: 'Mangal Dosha',
  mangalWho: (b, g, mb, mg) => `Mangal Dosha from the Moon: ${b} — ${mb ? 'Yes' : 'No'}; ${g} — ${mg ? 'Yes' : 'No'}.`,
  mangalBoth: 'Both charts have Mangal Dosha, so by tradition the two cancel each other (parihara). Still, have the wedding muhurta fixed by an astrologer.',
  mangalNone: 'Neither chart has Mangal Dosha from the Moon, which is a good sign.',
  mangalOne: 'Only one chart has Mangal Dosha. Traditionally it is linked to a fiery temperament or tension in married life. Fasting on Tuesdays, worship of Hanuman and an astrologer’s advice on remedies before marriage are helpful.',
  tipsHead: 'Tips for a happy married life', groom: 'Groom', bride: 'Bride',
};
