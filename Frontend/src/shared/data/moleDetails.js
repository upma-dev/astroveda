/**
 * A few more lines for a mole, shown when its row is opened. Matched by the words in the place name (English or Hindi),
 * so it also works for places the admin saved with the same names. Traditional beliefs, the same for both sides.
 * Order matters: the more exact place comes first.
 */
const DETAILS = [
  [/between the eyebrows|भौंहों के बीच/, 'This place is linked with decision making and leadership. Trust your judgement, but hear others out before a big step.', 'यह स्थान निर्णय लेने और नेतृत्व से जोड़ा जाता है। अपनी समझ पर भरोसा रखें, पर बड़े कदम से पहले दूसरों की बात भी सुनें।'],
  [/eyebrow|भौंह/, 'The eyebrows are linked with willpower and married life. Patience in talking things over keeps relations warm.', 'भौंह को इच्छाशक्ति और वैवाहिक जीवन से जोड़ा जाता है। धैर्य से बातचीत करने पर रिश्ते मधुर रहते हैं।'],
  [/forehead|माथे/, 'The forehead is linked with fortune, career and respect. Steady work and calm thinking are said to bring out its good side.', 'माथे को भाग्य, करियर और मान-सम्मान से जोड़ा जाता है। लगातार मेहनत और शांत सोच से इसका शुभ फल बढ़ता माना जाता है।'],
  [/eyelid|\beye\b|आँख/, 'The eyes are linked with outlook and feelings. Avoid needless doubt and speak your mind gently.', 'आँखों को नज़रिए और भावनाओं से जोड़ा जाता है। बेवजह शक से बचें और मन की बात प्यार से कहें।'],
  [/nose|नाक/, 'The nose is linked with self-respect, discipline and travel. Keep anger in check and plans will go more smoothly.', 'नाक को आत्मसम्मान, अनुशासन और यात्रा से जोड़ा जाता है। गुस्से पर काबू रखें तो काम आसानी से बनते हैं।'],
  [/cheek|गाल/, 'The cheeks are linked with family life and comforts. Time given to family and a check on spending both help.', 'गाल को पारिवारिक जीवन और सुख-सुविधा से जोड़ा जाता है। परिवार को समय देना और खर्च पर ध्यान रखना लाभ देता है।'],
  [/lip|होंठ/, 'The lips are linked with speech, affection and taste. Kind words are your strength; be careful with food habits.', 'होंठ को वाणी, प्रेम और स्वाद से जोड़ा जाता है। मीठी बोली आपकी ताकत है; खान-पान में संयम रखें।'],
  [/chin|ठोड़ी/, 'The chin is linked with firmness and independence. Being a little more open makes it easier for others to reach you.', 'ठोड़ी को दृढ़ता और स्वतंत्र सोच से जोड़ा जाता है। थोड़ा खुलकर मिलें तो लोग आपसे आसानी से जुड़ते हैं।'],
  [/\bear\b|कान/, 'The ears are linked with learning and foresight. Listening well before deciding brings the best results.', 'कान को ज्ञान और दूरदर्शिता से जोड़ा जाता है। फ़ैसले से पहले ध्यान से सुनना अच्छा फल देता है।'],
  [/neck|गर्दन/, 'The neck is linked with voice, talent and temperament. Practise your skill regularly and stay calm in arguments.', 'गर्दन को आवाज़, प्रतिभा और स्वभाव से जोड़ा जाता है। अपने हुनर का अभ्यास करते रहें और बहस में शांत रहें।'],
  [/shoulder|कंधे/, 'The shoulders are linked with responsibility and courage. Share the load instead of carrying it all alone.', 'कंधे को ज़िम्मेदारी और साहस से जोड़ा जाता है। सारा बोझ अकेले उठाने के बजाय काम बाँटें।'],
  [/chest|सीने/, 'The chest is linked with affection, partnership and peace of mind. A steady routine helps keep the mind settled.', 'सीने को स्नेह, जीवनसाथी और मन की शांति से जोड़ा जाता है। नियमित दिनचर्या से मन स्थिर रहता है।'],
  [/stomach|पेट/, 'The stomach is linked with food and savings. Simple meals and a small regular saving are advised.', 'पेट को खान-पान और बचत से जोड़ा जाता है। सादा भोजन और थोड़ी-थोड़ी नियमित बचत अच्छी मानी जाती है।'],
  [/navel|नाभि/, 'The area near the navel is linked with abundance and family happiness. Sharing what you have is said to increase it.', 'नाभि के आसपास का स्थान भरपूरता और पारिवारिक सुख से जोड़ा जाता है। बाँटने से सुख और बढ़ता माना जाता है।'],
  [/waist|कमर/, 'The waist is linked with balance through changing times. Keep some savings ready for the harder months.', 'कमर को बदलते समय में संतुलन से जोड़ा जाता है। मुश्किल दिनों के लिए कुछ बचत रखें।'],
  [/\bback\b|पीठ/, 'The back is linked with generosity and bearing duties. Help others, but keep an eye on your own needs too.', 'पीठ को उदारता और कर्तव्य निभाने से जोड़ा जाता है। दूसरों की मदद करें, पर अपनी ज़रूरतों का भी ध्यान रखें।'],
  [/palm|हथेली/, 'The palm is linked with earning and spending. Writing down your expenses helps money stay.', 'हथेली को कमाई और खर्च से जोड़ा जाता है। खर्च लिखकर रखने से धन टिकता है।'],
  [/wrist|कलाई/, 'The wrist is linked with skill and resourcefulness. Learning one craft well can open new chances.', 'कलाई को हुनर और सूझ-बूझ से जोड़ा जाता है। किसी एक कला में निपुण होने से नए अवसर मिलते हैं।'],
  [/thumb|अँगूठे/, 'The thumb is linked with willpower and fairness. Finish what you start and avoid being rigid.', 'अँगूठे को इच्छाशक्ति और न्यायप्रियता से जोड़ा जाता है। शुरू किया काम पूरा करें और ज़िद से बचें।'],
  [/index finger|तर्जनी/, 'The index finger is linked with ambition and leadership. Set clear goals and take your team along.', 'तर्जनी उँगली को महत्वाकांक्षा और नेतृत्व से जोड़ा जाता है। साफ़ लक्ष्य रखें और साथियों को साथ लेकर चलें।'],
  [/middle finger|बीच की उँगली/, 'The middle finger is linked with duty, patience and Saturn. Regular, honest effort is said to bring comfort.', 'बीच की उँगली को कर्तव्य, धैर्य और शनि से जोड़ा जाता है। नियमित और ईमानदार मेहनत से सुख मिलता माना जाता है।'],
  [/ring finger|अनामिका/, 'The ring finger is linked with art, name and the Sun. Show your work to others; it helps you get noticed.', 'अनामिका उँगली को कला, यश और सूर्य से जोड़ा जाता है। अपना काम लोगों के सामने रखें, इससे पहचान बनती है।'],
  [/little finger|छोटी उँगली/, 'The little finger is linked with speech, trade and Mercury. Read the terms carefully before any deal.', 'छोटी उँगली को वाणी, व्यापार और बुध से जोड़ा जाता है। कोई भी सौदा करने से पहले शर्तें ध्यान से पढ़ें।'],
  [/\barm\b|बाँह/, 'The arms are linked with capability and respect. Effort made with your own hands brings lasting results.', 'बाँह को योग्यता और सम्मान से जोड़ा जाता है। अपने दम पर की गई मेहनत टिकाऊ फल देती है।'],
  [/thigh|जाँघ/, 'The thighs are linked with courage, ventures and home comforts. Plan first, then move with confidence.', 'जाँघ को साहस, नए काम और घरेलू सुख से जोड़ा जाता है। पहले योजना बनाएँ, फिर भरोसे से आगे बढ़ें।'],
  [/knee|घुटने/, 'The knees are linked with friendship and steady progress. Good company helps you move ahead.', 'घुटने को मित्रता और धीरे-धीरे तरक्की से जोड़ा जाता है। अच्छी संगति आगे बढ़ने में मदद करती है।'],
  [/calf|पिंडली/, 'The calves are linked with movement and change. Choose changes with thought, not in a hurry.', 'पिंडली को गति और बदलाव से जोड़ा जाता है। बदलाव सोच-समझकर करें, जल्दबाज़ी में नहीं।'],
  [/ankle|टखने/, 'The ankles are linked with caution and self-reliance. Take one step at a time and ask for help when needed.', 'टखने को सावधानी और आत्मनिर्भरता से जोड़ा जाता है। एक-एक कदम बढ़ाएँ और ज़रूरत पर मदद लें।'],
  [/sole|तलवे/, 'The sole is linked with long journeys and new places. Keep papers and money in order before travelling.', 'तलवे को लंबी यात्रा और नई जगहों से जोड़ा जाता है। यात्रा से पहले कागज़ात और पैसों का इंतज़ाम रखें।'],
  [/foot|पैर/, 'The feet are linked with travel and life away from home. New places may bring both chances and expense.', 'पैर को यात्रा और घर से दूर के जीवन से जोड़ा जाता है। नई जगहें अवसर के साथ खर्च भी ला सकती हैं।'],
]

/** The extra lines for a place, in the asked language; empty when the place is not one of the usual ones. */
export const moleDetail = (place, hindi) => {
  const found = DETAILS.find(([words]) => words.test(place.toLowerCase()))
  return found ? found[hindi ? 2 : 1] : ''
}
