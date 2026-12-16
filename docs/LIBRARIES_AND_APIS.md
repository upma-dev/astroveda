# Astrology Samadhan: libraries aur APIs

Is project mein kaun si library aur bahari service use hui hai, kis kaam ke liye, aur code mein kahan. Versions `Backend/package.json` aur `Frontend/package.json` mein hain.

Secret keys sirf `Backend/.env` mein rehti hain. Unhe kisi document, chat ya code mein na likhein.

## 1. Rashi aur prediction (koi bahari API nahi)

**Library:** [`astronomy-engine`](https://www.npmjs.com/package/astronomy-engine) (MIT license, free, koi limit nahi). Code: `Backend/src/utils/jyotish.js`.

| Kya | Kaise nikalta hai |
|---|---|
| User ki rashi | **Vedic chandra rashi**: janm ke samay Chandrama kis sidereal raashi mein tha. Library tropical position deti hai, usme se Lahiri ayanamsa (lagbhag 24°) ghatate hain |
| Aaj ka prediction | **Chandra gochar**: aaj ka Chandrama user ki rashi se kaunse ghar (1 se 12) mein hai. Har ghar ke 2 likhe hue message hain |
| Shubh rang aur upay | Din (vaar) ke hisaab se |

**Zaroori baatein**
- Prediction ka text hamne likha hai. Library sirf grahon ki position batati hai. Ye poori kundli nahi hai (dasha, lagna, baaki grah nahi dekhe jaate).
- Janm samay India time (IST) maana jaata hai. Samay na ho to dopahar 12 baje: jis din Chandrama rashi badalta hai, us din janme logon ka jawab galat ho sakta hai.
- Janm sthan use nahi hota.
- Janm ki koi jaankari server se bahar nahi jaati.

**Kahan use hota hai**
- User app ke home par "meri rashi" ka horoscope.
- Subscription ke **Auto messages** (rashi wale, aur jisme `{prediction}` likha ho).
- Admin → Subscription Plans → Auto messages → **🔮 Predict** button (`GET /api/v1/admin/astrology/predictions/:sign`).
- Admin ne **Horoscope Content** mein us din ka daily horoscope daala ho, to calculated text ki jagah wahi jaata hai.

## 2. Bahari services (APIs)

| Service | Kis liye | Code | `.env` keys | Haalat |
|---|---|---|---|---|
| MongoDB | Database | `Backend/src/config/db.js` | `MONGODB_URI`, `MONGODB_DB_NAME` | Zaroori |
| Agora | Audio / video call (primary) | `Backend/src/modules/calls/`, `Frontend/src/modules/call/` | `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, `CALL_PROVIDER` | Keys hon to chalta hai |
| WebRTC + TURN | Call ka fallback | `Backend/src/modules/calls/` | `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` | TURN optional |
| AI chat (OpenAI-compatible, default Google Gemini) | "Samadhan AI" chat bot | `Backend/src/modules/assistant/` | `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | Key hone par |
| Backup AI (default Groq) | Main AI fail ho to | wahi | `AI2_API_KEY`, `AI2_BASE_URL`, `AI2_MODEL` | Optional |
| Anthropic (Claude) | `AI_API_KEY` na ho to chat bot | wahi | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Optional |
| SMTP (Gmail wagera) | E-mail: bill, messages | `Backend/src/core/mail/` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Set na ho to e-mail band |
| Firebase Cloud Messaging | Phone / browser ki notification bar (app band ho tab bhi) | `Backend/src/core/notifications/push.js`, `Frontend/src/realtime/push.js`, `Frontend/public/firebase-messaging-sw.js`, `Frontend/src/config/firebase.js` | `FIREBASE_SERVICE_ACCOUNT_PATH` (secret file ka path) | Chalu. User ko "Turn on" dabana hota hai; https ya localhost zaroori |
| OpenStreetMap map tiles (Leaflet) | Delivery zones, delivery app aur cart ka map | `Frontend/src/shared/components/MapView.jsx` | koi key nahi | Free; zyada traffic par paid map service lein |
| OpenStreetMap Nominatim | Current location ka pata (area, pincode) | `Frontend/src/shared/utils/location.js` | koi key nahi | Free, halke use ke liye. User ke coordinates is service ko jaate hain |
| Google Fonts | Website ke fonts | `Frontend/index.html` | koi nahi | Chalu |

**Abhi jude NAHI hain** (kuch ki keys `.env` mein hain, lekin code use nahi karta):

| Service | Asar |
|---|---|
| Razorpay | Online payment test mode mein hai. Live se pehle jodna zaroori |
| SMS OTP | Test OTP chalta hai. Live se pehle asli SMS service zaroori |
| Shiprocket | Delivery status haath se badalte hain |
| Google Maps | Use nahi hota |

## 3. Backend libraries (Node.js)

| Library | Kaam |
|---|---|
| express | API server |
| mongoose | MongoDB models |
| socket.io | Live notification, chat, call signalling |
| jsonwebtoken | Login token |
| bcryptjs | Admin password hash |
| helmet, cors, express-rate-limit | Security, allowed website, request limit |
| multer | Photo upload (aur astrologer selfie) |
| nodemailer | E-mail bhejna |
| pdfkit | Bill ka PDF |
| agora-token | Agora call token |
| firebase-admin | Push notification bhejna |
| @anthropic-ai/sdk | Claude API |
| astronomy-engine | Rashi aur gochar (upar dekhein) |
| dotenv, morgan | `.env` padhna, request log |
| nodemon, socket.io-client | Sirf development |

## 4. Frontend libraries

| Library | Kaam |
|---|---|
| react, react-dom, react-router-dom | App aur pages |
| vite, @vitejs/plugin-react | Build aur dev server |
| tailwindcss, @tailwindcss/vite, clsx, tailwind-merge | Design |
| framer-motion | Animation |
| lucide-react, react-icons | Icons |
| sonner | Chhote popup messages |
| axios | API call |
| socket.io-client | Live updates |
| agora-rtc-sdk-ng | Audio / video call |
| firebase | Is device ko notification ke liye register karna |

## 5. Browser ki apni suvidha
- **Camera** (`getUserMedia`): astrologer ki live selfie. Sirf `https` ya `localhost` par chalta hai. Selfie `Backend/private/selfies` mein save hoti hai, automatic face matching nahi hai.

## 6. Photos
Demo photos Unsplash se hain. Source har folder ki `CREDITS.md` mein hai (`Frontend/public/seed/`).

## 7. Nayi library ya API jodein to
Is file mein ek line jodein: naam, kaam, code ka folder aur `.env` key ka naam (value nahi).
