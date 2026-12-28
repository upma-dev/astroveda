/**
 * Finds a place on the body by the words people really type: English, Hindi or Hindi in Latin letters ("gaal", "naak",
 * "right hand"), half-typed words and small spelling mistakes included.
 */
import { DEFAULT_MOLES, HINDI_MOLES } from './moles'

// [what the place name contains (English or Hindi), other words for it]
const WORDS = [
  [/right|दाएँ|दाईं/, 'right daya dayan daye dayi dahina dahine seedha दायां दाएं दायीं दाहिना दाहिने सीधा'],
  [/left|बाएँ|बाईं/, 'left baya bayan baye bayi ulta बायां बाएं बायीं उल्टा'],
  [/forehead|माथे/, 'forehead matha mathe maatha lalat sar माथा ललाट'],
  [/head|सिर/, 'head scalp sir sar hair baal bal सिर सर बाल'],
  [/temple|कनपटी/, 'temple kanpati kanpatti कनपटी'],
  [/eyebrow|भौंह/, 'eyebrow brow bhauh bhauhe bhonh bhou bhavein भौंह भौं'],
  [/\beye\b|eyelid|आँख/, 'eye eyelid aankh ankh aankhe palak आंख पलक'],
  [/nose|नाक/, 'nose naak nak nostril नाक'],
  [/cheek|गाल/, 'cheek gaal gal gaalo गाल'],
  [/jaw|जबड़े/, 'jaw jabda jabde jabra जबड़ा'],
  [/lip\b|होंठ/, 'lip hoth honth hont labh मुंह होंठ होठ ओंठ mouth muh'],
  [/mouth|मुँह/, 'mouth muh munh mooh lip hoth मुंह होंठ'],
  [/tongue|जीभ/, 'tongue jeebh jibh zuban जीभ ज़ुबान'],
  [/chin|ठोड़ी/, 'chin thodi thudi thoddi ठोड़ी ठुड्डी'],
  [/\bear\b|कान/, 'ear kaan kan कान'],
  [/neck|गर्दन/, 'neck gardan garden gala gale throat गर्दन गला'],
  [/collarbone|हँसली/, 'collarbone collar hansli hasli bone हंसली'],
  [/shoulder|कंधे/, 'shoulder kandha kandhe kanda कंधा कंधे'],
  [/armpit|बगल/, 'armpit underarm bagal kaankh बगल कांख'],
  [/chest|सीने/, 'chest breast seena sina chhati chati stan सीना छाती स्तन'],
  [/ribs|पसली/, 'ribs rib pasli pasliyan पसली'],
  [/\bback$|upper back|lower back|spine|पीठ|रीढ़/, 'back peeth pith spine reedh पीठ रीढ़'],
  [/lower back|पीठ के निचले/, 'kamar कमर'],
  [/stomach|abdomen|पेट/, 'stomach belly tummy abdomen pet pait पेट'],
  [/navel|नाभि/, 'navel belly button nabhi naabhi dhori नाभि पेट'],
  [/waist|कमर/, 'waist kamar कमर'],
  [/\bhip\b|कूल्हे/, 'hip buttock bum kulha kulhe koolha nitamb कूल्हा नितंब'],
  [/private|गुप्त/, 'private part gupt ang genital गुप्त अंग'],
  [/\barm\b|forearm|elbow|बाँह|कोहनी/, 'arm hand baah baanh bah bazu baju haath hath बांह बाजू हाथ'],
  [/elbow|कोहनी/, 'elbow kohni kohani कोहनी'],
  [/forearm/, 'forearm'],
  [/palm|हथेली/, 'palm hand hatheli hathelee haath hath हथेली हाथ'],
  [/wrist|कलाई/, 'wrist hand kalai kalaai haath hath कलाई हाथ'],
  [/the (right|left) hand|हाथ के/, 'hand haath hath हाथ'],
  [/thumb|(दाएँ|बाएँ) अँगूठे/, 'thumb finger angutha anguthe hand haath hath अंगूठा उंगली हाथ'],
  [/finger|उँगली/, 'finger ungli unglee anguli hand haath hath उंगली अंगुली हाथ'],
  [/index|तर्जनी/, 'index first tarjani तर्जनी'],
  [/ring|अनामिका/, 'ring anamika अनामिका'],
  [/little|छोटी उँगली/, 'little pinky small chhoti choti kanishtha कनिष्ठा छोटी'],
  [/thigh|जाँघ/, 'thigh leg jaangh jangh jaang pair per जांघ पैर'],
  [/knee|घुटने/, 'knee leg ghutna ghutne pair per घुटना पैर'],
  [/calf|पिंडली/, 'calf leg pindli pindali pair per पिंडली पैर'],
  [/shin|नरहर/, 'shin leg narhar pair per पैर'],
  [/ankle|टखने/, 'ankle foot takhna takhne pair per टखना पैर'],
  [/heel|एड़ी/, 'heel foot edi aedi eddi pair per एड़ी पैर'],
  [/sole|तलवे/, 'sole foot feet talwa talwe talva pair per तलवा पैर'],
  [/\btoe|पैर के अँगूठे|पैर की उँगलियों/, 'toe foot feet finger ungli angutha pair per अंगूठा उंगली पैर'],
  [/foot|पैर के ऊपरी/, 'foot feet leg pair per panja पैर पंजा'],
]
const SKIP = new Set('on the of a an in at to my is what does mean meaning mole moles til body part side near me mein main par pe pr ka ki ke hai ho तिल पर में का की के है'.split(' '))

/** One spelling for letters that are typed in more than one way (आँख / आंख, ठोड़ी / ठोडी). */
const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/\u093C/g, '').replace(/\u0901/g, '\u0902')
const split = (s) => plain(s).split(/[^a-z0-9\u0900-\u097F]+/).filter(Boolean)

// the built-in lists hold the same places in the same order: either language finds them
const TWIN = new Map(DEFAULT_MOLES.areas.flatMap((a, i) => a.spots.flatMap((s, j) => { const h = HINDI_MOLES.areas[i].spots[j]; return [[s.place, h.place], [h.place, s.place]] })))

// typing the name of a whole group shows all of it; in the order of the built-in groups
const GROUP = ['face chehra chehre चेहरा', '', 'hand haath hath हाथ', 'leg pair per पैर']
const GROUP_OF = new Map([DEFAULT_MOLES, HINDI_MOLES].flatMap((list) => list.areas.flatMap((a, i) => a.spots.map((s) => [s.place, GROUP[i]]))))

const memo = new Map()
const wordsOf = (place) => {
  if (!memo.has(place)) {
    const name = `${place} ${TWIN.get(place) || ''}`.toLowerCase().normalize('NFC')
    memo.set(place, [...new Set(split(`${name} ${GROUP_OF.get(place) || ''} ${WORDS.filter(([rx]) => rx.test(place.toLowerCase().normalize('NFC')) || rx.test((TWIN.get(place) || '').toLowerCase().normalize('NFC'))).map(([, w]) => w).join(' ')}`))])
  }
  return memo.get(place)
}

/** True when the words differ by one letter: added, missing, changed or two swapped. */
const near = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const [x, y] = [a.slice(i), b.slice(i)]
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}

/** The spots that fit what was typed: whole words if any fit, else half-typed ones, else a near spelling; null when nothing worth searching was typed. */
export const findMoles = (spots, typed) => {
  const asked = split(typed).filter((w) => !SKIP.has(w))
  if (!asked.length) return null
  const forms = asked.map((w) => (/^[a-z]{3,}s$/.test(w) ? [w, w.slice(0, -1)] : [w])) // cheeks, eyes
  const pick = (fits) => spots.filter((s) => forms.every((f) => wordsOf(s.place).some((w) => f.some((x) => fits(w, x)))))
  const whole = pick((w, x) => w === x)
  if (whole.length) return whole
  const found = pick((w, x) => w.startsWith(x)) // still typing
  return found.length ? found : pick((w, x) => x.length >= 4 && w.length >= 4 && near(w, x))
}
