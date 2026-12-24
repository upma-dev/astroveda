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
    ['On the nose', 'A disciplined, talented person who enjoys travel and variety.'],
    ['Right cheek', { m: 'Prosperity and a happy family life.', f: 'A sensitive nature; progress comes steadily.' }],
    ['Left cheek', { m: 'Expenses run high; a simple life brings peace.', f: 'Prosperity and a happy family life.' }],
    ['Upper lip', 'A loving nature, good speech and a liking for good food.'],
    ['Lower lip', 'Focus and interest in study or a chosen field.'],
    ['On the chin', 'A firm, independent nature that others find a little reserved.'],
    ['On the ear', 'Sharp mind, long-sightedness and comforts in life.'],
  ],
  'Neck and body': [
    ['Front of the neck', 'A sweet voice, artistic talent and unexpected gains.'],
    ['Back of the neck', 'A quick temper; patience brings better results.'],
    ['Right shoulder', { m: 'Courage and success through determination.', f: 'Responsibility is handled well.' }],
    ['Left shoulder', { m: 'A stubborn streak; teamwork helps.', f: 'Good fortune and courage.' }],
    ['Right side of the chest', { m: 'Wealth and a good life partner.', f: 'Hard work before comfort.' }],
    ['Left side of the chest', { m: 'A restless heart; steadiness pays off.', f: 'Affection and happiness in family life.' }],
    ['On the back', 'A broad-minded person who carries others along; earns and spends freely.'],
    ['On the stomach', 'A lover of good food who should build a habit of saving.'],
    ['Near the navel', 'Comfort, abundance and a cheerful life.'],
    ['On the waist', 'A life with some ups and downs, met with calm.'],
  ],
  'Hands and arms': [
    ['Right arm', { m: 'Respect, intelligence and capability.', f: 'Skill and a helpful nature.' }],
    ['Left arm', { m: 'Progress through persistence.', f: 'Respect, intelligence and comforts.' }],
    ['Right palm', { m: 'Strength in earning and holding money.', f: 'Money comes, but saving needs attention.' }],
    ['Left palm', { m: 'Spending is high; keep a budget.', f: 'Strength in earning and holding money.' }],
    ['On the wrist', 'A creative, resourceful person.'],
    ['On the thumb', 'A practical, fair and hard-working nature.'],
    ['Index finger', 'Ambition and a wish to lead.'],
    ['Middle finger', 'A peaceful, comfortable life.'],
    ['Ring finger', 'Knowledge, fame and recognition.'],
    ['Little finger', 'A talent for business and communication.'],
  ],
  'Legs and feet': [
    ['Right thigh', { m: 'Courage and success in ventures.', f: 'A capable person who manages a home well.' }],
    ['Left thigh', { m: 'Effort is needed before results.', f: 'Comforts and good support from others.' }],
    ['On the knee', 'A simple, friendly nature; success through steady work.'],
    ['On the calf', 'An active person who likes movement and change.'],
    ['On the ankle', 'A careful, self-reliant nature.'],
    ['Top of the foot', 'Travel, often far from home.'],
    ['Sole of the foot', 'Travel to distant places and new experiences.'],
  ],
}

/** The same, as rows that can be edited and saved: { place, male, female }. */
export const DEFAULT_MOLES = {
  areas: Object.entries(AREAS).map(([name, spots]) => ({ name, spots: spots.map(([place, t]) => ({ place, male: typeof t === 'string' ? t : t.m, female: typeof t === 'string' ? t : t.f })) })),
  note: 'These are traditional beliefs, not certainties. A mole that changes size, shape or colour, itches or bleeds should be shown to a doctor.',
}

// The app's own Hindi for the built-in list, so it does not depend on the translator. Same order as above:
// [place, meaning] when it is the same for everyone, else [place, for men, for women].
const HINDI = [
  ['चेहरा', [
    ['माथे के बीच में', 'मेहनत से सफलता, सम्मान और मज़बूत सोच मिलती है।'],
    ['माथे के दाईं ओर', 'धन बढ़ता है और काम में अच्छा पद मिलता है।', 'धैर्य से किए प्रयास का फल मिलता है; खर्च सोचकर करें।'],
    ['माथे के बाईं ओर', 'पैसा संघर्ष से आता है; बचत काम आती है।', 'अच्छा भाग्य, सम्मान और सुखी घर मिलता है।'],
    ['दोनों भौंहों के बीच', 'नेतृत्व की क्षमता, तेज़ सोच और आगे बढ़ने के अवसर।'],
    ['दाईं भौंह पर', 'सुखी वैवाहिक जीवन और जीवनसाथी का साथ।', 'दृढ़ इच्छाशक्ति; अपनी मेहनत से सफलता।'],
    ['बाईं भौंह पर', 'पैसों में उतार-चढ़ाव; बड़े फ़ैसले सोच-समझकर लें।', 'सुखी वैवाहिक जीवन और जीवनसाथी का साथ।'],
    ['दाईं आँख या पलक पर', 'धन का अच्छा भाग्य और जीवनसाथी से गहरा लगाव।', 'सावधान और विचारशील स्वभाव।'],
    ['बाईं आँख या पलक पर', 'विचारशील स्वभाव; बेवजह चिंता से बचें।', 'धन का अच्छा भाग्य और जीवनसाथी से गहरा लगाव।'],
    ['नाक पर', 'अनुशासित और प्रतिभाशाली व्यक्ति, जिसे घूमना और नयापन पसंद है।'],
    ['दाएँ गाल पर', 'समृद्धि और सुखी पारिवारिक जीवन।', 'भावुक स्वभाव; तरक्की धीरे-धीरे पर पक्की।'],
    ['बाएँ गाल पर', 'खर्च अधिक रहता है; सादा जीवन शांति देता है।', 'समृद्धि और सुखी पारिवारिक जीवन।'],
    ['ऊपरी होंठ पर', 'प्रेमपूर्ण स्वभाव, मीठी वाणी और अच्छे भोजन का शौक।'],
    ['निचले होंठ पर', 'पढ़ाई या चुने हुए काम में एकाग्रता और रुचि।'],
    ['ठोड़ी पर', 'दृढ़ और स्वतंत्र स्वभाव, जो दूसरों को थोड़ा संकोची लगता है।'],
    ['कान पर', 'तेज़ दिमाग, दूरदर्शिता और जीवन में सुख-सुविधा।'],
  ]],
  ['गर्दन और शरीर', [
    ['गर्दन के आगे', 'मीठी आवाज़, कला की प्रतिभा और अचानक लाभ।'],
    ['गर्दन के पीछे', 'जल्दी गुस्सा आता है; धैर्य से अच्छे परिणाम मिलते हैं।'],
    ['दाएँ कंधे पर', 'साहस और लगन से सफलता।', 'ज़िम्मेदारी अच्छी तरह निभाती हैं।'],
    ['बाएँ कंधे पर', 'थोड़ा ज़िद्दी स्वभाव; मिलकर काम करना लाभ देता है।', 'अच्छा भाग्य और साहस।'],
    ['सीने के दाईं ओर', 'धन और अच्छा जीवनसाथी।', 'मेहनत के बाद सुख।'],
    ['सीने के बाईं ओर', 'मन चंचल रहता है; स्थिरता से लाभ होता है।', 'पारिवारिक जीवन में स्नेह और खुशी।'],
    ['पीठ पर', 'बड़े दिल वाला व्यक्ति जो सबको साथ लेकर चलता है; खुलकर कमाता और खर्च करता है।'],
    ['पेट पर', 'खाने का शौकीन; बचत की आदत डालें।'],
    ['नाभि के पास', 'सुख, भरपूरता और खुशहाल जीवन।'],
    ['कमर पर', 'जीवन में कुछ उतार-चढ़ाव, जिन्हें शांति से संभालते हैं।'],
  ]],
  ['हाथ और बाँह', [
    ['दाईं बाँह पर', 'सम्मान, बुद्धि और योग्यता।', 'कुशलता और मददगार स्वभाव।'],
    ['बाईं बाँह पर', 'लगातार प्रयास से तरक्की।', 'सम्मान, बुद्धि और सुख-सुविधा।'],
    ['दाईं हथेली पर', 'पैसा कमाने और बचाने की क्षमता।', 'पैसा आता है, पर बचत पर ध्यान दें।'],
    ['बाईं हथेली पर', 'खर्च अधिक रहता है; बजट बनाकर चलें।', 'पैसा कमाने और बचाने की क्षमता।'],
    ['कलाई पर', 'रचनात्मक और सूझ-बूझ वाला व्यक्ति।'],
    ['अँगूठे पर', 'व्यावहारिक, न्यायप्रिय और मेहनती स्वभाव।'],
    ['तर्जनी उँगली पर', 'महत्वाकांक्षा और नेतृत्व करने की इच्छा।'],
    ['बीच की उँगली पर', 'शांत और आरामदायक जीवन।'],
    ['अनामिका उँगली पर', 'ज्ञान, प्रसिद्धि और पहचान।'],
    ['छोटी उँगली पर', 'व्यापार और बातचीत में निपुणता।'],
  ]],
  ['पैर और पंजे', [
    ['दाईं जाँघ पर', 'साहस और कामों में सफलता।', 'घर को अच्छी तरह संभालने वाली समझदार महिला।'],
    ['बाईं जाँघ पर', 'फल पाने से पहले मेहनत करनी पड़ती है।', 'सुख-सुविधा और दूसरों का अच्छा सहयोग।'],
    ['घुटने पर', 'सरल और मिलनसार स्वभाव; लगातार काम से सफलता।'],
    ['पिंडली पर', 'फुर्तीला व्यक्ति जिसे घूमना और बदलाव पसंद है।'],
    ['टखने पर', 'सावधान और आत्मनिर्भर स्वभाव।'],
    ['पैर के ऊपरी भाग पर', 'यात्राएँ, अक्सर घर से दूर।'],
    ['पैर के तलवे पर', 'दूर देश की यात्रा और नए अनुभव।'],
  ]],
]

export const HINDI_MOLES = {
  areas: HINDI.map(([name, spots]) => ({ name, spots: spots.map(([place, male, female = male]) => ({ place, male, female })) })),
  note: 'ये पारंपरिक मान्यताएँ हैं, पक्की बातें नहीं। अगर कोई तिल आकार, रूप या रंग बदले, उसमें खुजली हो या खून आए, तो डॉक्टर को दिखाएँ।',
}
