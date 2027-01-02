// Built-in lines for the daily message to subscribers. The admin can add their own shayari and quotes on top.
export const RASHI = {
  Aries: { emoji: '♈', hindi: 'Mesh', hi: 'मेष' }, Taurus: { emoji: '♉', hindi: 'Vrishabh', hi: 'वृषभ' }, Gemini: { emoji: '♊', hindi: 'Mithun', hi: 'मिथुन' },
  Cancer: { emoji: '♋', hindi: 'Kark', hi: 'कर्क' }, Leo: { emoji: '♌', hindi: 'Singh', hi: 'सिंह' }, Virgo: { emoji: '♍', hindi: 'Kanya', hi: 'कन्या' },
  Libra: { emoji: '♎', hindi: 'Tula', hi: 'तुला' }, Scorpio: { emoji: '♏', hindi: 'Vrischik', hi: 'वृश्चिक' }, Sagittarius: { emoji: '♐', hindi: 'Dhanu', hi: 'धनु' },
  Capricorn: { emoji: '♑', hindi: 'Makar', hi: 'मकर' }, Aquarius: { emoji: '♒', hindi: 'Kumbh', hi: 'कुंभ' }, Pisces: { emoji: '♓', hindi: 'Meen', hi: 'मीन' },
};

export const SHAYARI = [
  'Sitaron se aage jahan aur bhi hain,\nTere hausle ke imtihaan aur bhi hain. ✨',
  'Raat jitni bhi gehri ho, savera aata hai,\nSabr rakhne walon ka waqt bhi sunehra aata hai. 🌅',
  'Chaand bhi ghat kar phir se poora hota hai,\nToota hua har sapna bhi zaroori nahi adhoora hota hai. 🌙',
  'Muskurahat ko apni aadat bana lo,\nHar mushkil ko hans kar raasta dikha do. 😊',
  'Deep jalao mann mein vishwas ka,\nAndhera khud pata poochhega ujaas ka. 🪔',
  'Phool khilte hain to khushboo bikhar jaati hai,\nAchhi soch se zindagi sanwar jaati hai. 🌸',
  'Manzil door sahi, kadam rukne na paayein,\nUmmeed ke diye kabhi bujhne na paayein. 🕯️',
  'Har subah ek naya paigaam laati hai,\nJo jaag jaaye, kismat usi ke naam aati hai. 🌞',
  'Waqt ka pahiya ghoomta zaroor hai,\nMehnat karne wala chamakta zaroor hai. 🌟',
  'Dil saaf ho to dua asar karti hai,\nNeeyat achhi ho to raah khud safar karti hai. 🙏',
];

/** The same in Devanagari, in the same order, for people who chose Hindi in the app. */
export const SHAYARI_HI = [
  'सितारों से आगे जहाँ और भी हैं,\nतेरे हौसले के इम्तिहाँ और भी हैं। ✨',
  'रात जितनी भी गहरी हो, सवेरा आता है,\nसब्र रखने वालों का वक़्त भी सुनहरा आता है। 🌅',
  'चाँद भी घटकर फिर से पूरा होता है,\nटूटा हुआ हर सपना भी ज़रूरी नहीं अधूरा होता है। 🌙',
  'मुस्कुराहट को अपनी आदत बना लो,\nहर मुश्किल को हँसकर रास्ता दिखा दो। 😊',
  'दीप जलाओ मन में विश्वास का,\nअँधेरा ख़ुद पता पूछेगा उजास का। 🪔',
  'फूल खिलते हैं तो ख़ुशबू बिखर जाती है,\nअच्छी सोच से ज़िंदगी सँवर जाती है। 🌸',
  'मंज़िल दूर सही, क़दम रुकने न पाएँ,\nउम्मीद के दीये कभी बुझने न पाएँ। 🕯️',
  'हर सुबह एक नया पैग़ाम लाती है,\nजो जाग जाए, क़िस्मत उसी के नाम आती है। 🌞',
  'वक़्त का पहिया घूमता ज़रूर है,\nमेहनत करने वाला चमकता ज़रूर है। 🌟',
  'दिल साफ़ हो तो दुआ असर करती है,\nनीयत अच्छी हो तो राह ख़ुद सफ़र करती है। 🙏',
];
export const QUOTES_HI = [
  '🌻 आज का दिन दोबारा नहीं आएगा, इसे मुस्कुराहट के साथ जियो।',
  '🚀 छोटे क़दम भी रोज़ उठाओ तो लंबी दूरी तय हो जाती है।',
  '🕊️ जो बदल नहीं सकते उसे जाने दो, जो बदल सकते हो उस पर लग जाओ।',
  '🔥 डर के आगे ही आपकी असली ताक़त शुरू होती है।',
  '💎 धैर्य वह हीरा है जो हर किसी के पास नहीं होता।',
  '🌈 हर बारिश के बाद इंद्रधनुष का मौका ज़रूर आता है।',
  '🙏 शुक्र करने वाले दिल में ख़ुशी कभी कम नहीं होती।',
  '🌿 शांत मन सबसे सही जवाब ढूँढ लेता है।',
  '⭐ अपनी तुलना सिर्फ़ अपने बीते कल से कीजिए।',
  '🤗 किसी को दी हुई मुस्कान लौटकर ज़रूर आती है।',
];

export const QUOTES = [
  '🌻 Aaj ka din dobara nahi aayega, isse muskurahat ke saath jiyo.',
  '🚀 Chhote kadam bhi roz uthao to lambi doori tay ho jaati hai.',
  '🕊️ Jo badal nahi sakte use jaane do, jo badal sakte ho us par lag jao.',
  '🔥 Darr ke aage hi aapki asli taqat shuru hoti hai.',
  '💎 Dhairya woh heera hai jo har kisi ke paas nahi hota.',
  '🌈 Har baarish ke baad indradhanush ka mauka zaroor aata hai.',
  '🙏 Shukr karne wale dil mein khushi kabhi kam nahi hoti.',
  '🌿 Shaant mann sabse sahi jawab dhoondh leta hai.',
  '⭐ Apni tulna sirf apne beete kal se kijiye.',
  '🤗 Kisi ko di hui muskaan lautkar zaroor aati hai.',
];
