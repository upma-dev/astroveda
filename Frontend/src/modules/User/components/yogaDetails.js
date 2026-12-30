/**
 * What each row of the Yoga & Dosha tab means, by the label the backend sends. `rule` says how the yoga forms and must
 * match yogas() in Backend/src/utils/kundli.js. Each text is [English, Hindi]; other languages are left to the page translator.
 */
export const YOGA_DETAILS = {
  'Mangal Dosh vivechan': {
    rule: ['Mars is in the 1st, 2nd, 4th, 7th, 8th or 12th house from the Lagna or from the Moon. From both it is counted as strong, from only one as mild.', 'जब मंगल लग्न या चंद्र से 1, 2, 4, 7, 8 या 12वें भाव में हो। दोनों से हो तो प्रबल और केवल एक से हो तो सामान्य माना जाता है।'],
    present: ['Traditionally linked with a quick temper and friction in married life, and also with energy and courage. It is looked at mainly when matching Kundlis for marriage. Many charts have it, and other placements can reduce it.', 'परंपरा में इसे स्वभाव की तेज़ी और दाम्पत्य में मतभेद से जोड़ा जाता है, साथ ही ऊर्जा और साहस से भी। इसे मुख्य रूप से विवाह के लिए कुंडली मिलान में देखा जाता है। यह बहुत सी कुंडलियों में होता है और अन्य ग्रह स्थितियाँ इसका असर कम कर सकती हैं।'],
    absent: ['Mars is not in any of these houses, so this dosha is not counted in your chart.', 'मंगल इन भावों में नहीं है, इसलिए आपकी कुंडली में यह दोष नहीं माना जाता।'],
  },
  'Kalsarp Dosh / Yog': {
    rule: ['All seven planets from the Sun to Saturn are on one side of the line between Rahu and Ketu.', 'जब सूर्य से शनि तक सातों ग्रह राहु और केतु के बीच एक ही ओर हों।'],
    present: ['Traditionally linked with ups and downs, delays and success after hard work. Its effect depends on the houses of Rahu and Ketu and on the rest of the chart.', 'परंपरा में इसे उतार-चढ़ाव, देरी और परिश्रम के बाद सफलता से जोड़ा जाता है। इसका असर राहु-केतु के भाव और बाकी कुंडली पर निर्भर करता है।'],
    absent: ['Your planets are on both sides of the Rahu-Ketu line, so this yoga does not form.', 'आपके ग्रह राहु-केतु की रेखा के दोनों ओर हैं, इसलिए यह योग नहीं बनता।'],
  },
  'Nala Yoga': {
    rule: ['All seven planets from the Sun to Saturn are in dual signs: Gemini, Virgo, Sagittarius or Pisces.', 'जब सूर्य से शनि तक सातों ग्रह द्विस्वभाव राशियों (मिथुन, कन्या, धनु, मीन) में हों।'],
    present: ['Traditionally a sign of skill in many kinds of work, a flexible mind and the ability to adapt.', 'परंपरा में इसे कई कामों में निपुणता, लचीली सोच और परिस्थिति के अनुसार ढलने की क्षमता का संकेत माना जाता है।'],
    absent: ['Your planets are not all in dual signs. This yoga is rare, and not having it is not a fault.', 'आपके सभी ग्रह द्विस्वभाव राशियों में नहीं हैं। यह योग कम ही बनता है और इसका न होना कोई दोष नहीं है।'],
  },
  'Chandra-Mangal Yoga': {
    rule: ['The Moon and Mars are together in one sign.', 'जब चंद्र और मंगल एक ही राशि में साथ हों।'],
    present: ['Traditionally linked with earning ability, enterprise and strong will. Emotions can also run high, so patience helps.', 'परंपरा में इसे धन कमाने की क्षमता, उद्यम और दृढ़ इच्छाशक्ति से जोड़ा जाता है। भावनाएँ भी तेज़ हो सकती हैं, इसलिए धैर्य लाभ देता है।'],
    absent: ['The Moon and Mars are in different signs in your chart. This is not a fault.', 'आपकी कुंडली में चंद्र और मंगल अलग-अलग राशियों में हैं। यह कोई दोष नहीं है।'],
  },
  'Budh-Aditya Yoga': {
    rule: ['The Sun and Mercury are together in one sign.', 'जब सूर्य और बुध एक ही राशि में साथ हों।'],
    present: ['Traditionally linked with intelligence, clear speech, learning and respect at work. It is weaker when Mercury is very close to the Sun (combust).', 'परंपरा में इसे बुद्धि, स्पष्ट वाणी, विद्या और कार्यक्षेत्र में सम्मान से जोड़ा जाता है। बुध सूर्य के बहुत पास (अस्त) हो तो इसका फल कम माना जाता है।'],
    absent: ['The Sun and Mercury are in different signs in your chart. This is not a fault.', 'आपकी कुंडली में सूर्य और बुध अलग-अलग राशियों में हैं। यह कोई दोष नहीं है।'],
  },
  'Anapha Yoga': {
    rule: ['Mars, Mercury, Jupiter, Venus or Saturn is in the 12th sign from the Moon, and none of them is in the 2nd.', 'जब चंद्र से 12वीं राशि में मंगल, बुध, बृहस्पति, शुक्र या शनि हो और चंद्र से दूसरी राशि में इनमें से कोई न हो।'],
    present: ['Traditionally linked with a good personality, self-respect, good conduct and a good name. The planet that forms it colours the result.', 'परंपरा में इसे अच्छे व्यक्तित्व, आत्मसम्मान, अच्छे आचरण और यश से जोड़ा जाता है। जिस ग्रह से योग बनता है, उसका स्वभाव फल में दिखता है।'],
    absent: ['The planets around your Moon do not form this yoga. This is not a fault.', 'आपके चंद्र के आसपास के ग्रहों से यह योग नहीं बनता। यह कोई दोष नहीं है।'],
  },
  'Neecha-Bhanga Raj Yoga': {
    rule: ['A planet is in its sign of debilitation, but the lord of that sign, or the planet exalted there, is in the 1st, 4th, 7th or 10th house from the Lagna or the Moon.', 'जब कोई ग्रह अपनी नीच राशि में हो, पर उस राशि का स्वामी या उस राशि में उच्च होने वाला ग्रह लग्न या चंद्र से 1, 4, 7 या 10वें भाव में हो।'],
    present: ['The weakness of the debilitated planet is taken as cancelled. Traditionally it points to rising after early struggle.', 'नीच ग्रह की कमज़ोरी भंग मानी जाती है। परंपरा में इसे शुरुआती संघर्ष के बाद उन्नति का संकेत माना जाता है।'],
    absent: ['Either no planet is debilitated in your chart, or its debilitation is not cancelled by this rule.', 'आपकी कुंडली में या तो कोई ग्रह नीच का नहीं है, या इस नियम से उसका नीच भंग नहीं होता।'],
  },
  'Parashari Raj Yoga': {
    rule: ['The lord of a kendra (houses 1, 4, 7, 10) and the lord of a trikona (houses 1, 5, 9) are together, in each other\'s signs, or facing each other.', 'जब केंद्र (1, 4, 7, 10) और त्रिकोण (1, 5, 9) भाव के स्वामी साथ हों, एक-दूसरे की राशि में हों या आमने-सामने हों।'],
    present: ['Traditionally linked with progress, position and respect. It is said to show most in the Dasha of the planets that form it.', 'परंपरा में इसे उन्नति, पद और मान-सम्मान से जोड़ा जाता है। इसका फल विशेष रूप से योग बनाने वाले ग्रहों की दशा में माना जाता है।'],
    absent: ['The kendra and trikona lords are not linked in this way in your chart. Success is also judged from many other factors.', 'आपकी कुंडली में केंद्र और त्रिकोण के स्वामियों का ऐसा संबंध नहीं है। सफलता कई और बातों से भी देखी जाती है।'],
  },
  'Vimal Viparit Raj Yoga': {
    rule: ['The lord of the 12th house is in the 6th, 8th or 12th house.', 'जब 12वें भाव का स्वामी 6, 8 या 12वें भाव में हो।'],
    present: ['Traditionally linked with gain out of difficulty, control over spending and an independent nature.', 'परंपरा में इसे कठिनाई से लाभ, खर्च पर नियंत्रण और स्वतंत्र स्वभाव से जोड़ा जाता है।'],
    absent: ['The lord of your 12th house is in another house. This is not a fault.', 'आपके 12वें भाव का स्वामी किसी और भाव में है। यह कोई दोष नहीं है।'],
  },
  'Voshi Yoga': {
    rule: ['Mars, Mercury, Jupiter, Venus or Saturn is in the 12th sign from the Sun.', 'जब सूर्य से 12वीं राशि में मंगल, बुध, बृहस्पति, शुक्र या शनि हो।'],
    present: ['Traditionally linked with learning, good memory, a giving nature and influence. The planet that forms it colours the result.', 'परंपरा में इसे विद्या, अच्छी स्मरण शक्ति, दानशीलता और प्रभाव से जोड़ा जाता है। जिस ग्रह से योग बनता है, उसका स्वभाव फल में दिखता है।'],
    absent: ['None of these planets is in the 12th sign from your Sun. This is not a fault.', 'आपके सूर्य से 12वीं राशि में इनमें से कोई ग्रह नहीं है। यह कोई दोष नहीं है।'],
  },
  'Dhan Yoga': {
    rule: ['Two of the lords of the 2nd, 5th, 9th and 11th houses are together, in each other\'s signs, or facing each other.', 'जब 2, 5, 9 और 11वें भाव के स्वामियों में से कोई दो साथ हों, एक-दूसरे की राशि में हों या आमने-सामने हों।'],
    present: ['Traditionally linked with earning and saving money. It is said to show most in the Dasha of the planets that form it.', 'परंपरा में इसे धन कमाने और जोड़ने से जोड़ा जाता है। इसका फल विशेष रूप से योग बनाने वाले ग्रहों की दशा में माना जाता है।'],
    absent: ['The lords of the money houses are not linked in this way in your chart. This does not mean a lack of money; income is judged from many other factors too.', 'आपकी कुंडली में धन भावों के स्वामियों का ऐसा संबंध नहीं है। इसका अर्थ धन की कमी नहीं है; आय कई और बातों से भी देखी जाती है।'],
  },
}
