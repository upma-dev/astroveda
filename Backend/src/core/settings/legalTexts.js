/**
 * Starting texts for the privacy and support pages. The admin can change them in Admin > Global > Legal pages.
 * {phone} and {email} are filled in from Admin > Global > Business & logos; a line whose detail is not set there is left out.
 * They must say what the app really does: change them together with the code (what is collected, who gets it, what deleting erases).
 */
const CONTACT = `- Phone: {phone}
- Email: {email}`;

export const CUSTOMER_PRIVACY = `
This policy explains what Astro Samadhan (the "App", and our website) collects about you, why we need it, who can see it and what you can do about it.

# What we collect
- Account details: your name and mobile number, and your email, photo, gender, city and language if you add them.
- Birth details: date, time and place of birth, for you and for the family members or partners you add. They are needed for a Kundli, a match or a horoscope.
- Consultations: your bookings, chat messages, call times and length, ratings and reviews.
- Orders: products, delivery address, and the messages and photos you send us about an order.
- Payments: wallet top-ups, purchases and refunds. Your card, UPI and bank details are entered with our payment partner; we do not store them.
- AI features: your questions to Samadhan AI and its answers, and your saved Kundlis, matches, sketches and palm readings.
- Device details: what is needed to run the App safely, and a notification token if you allow notifications.

# Permissions the App asks for
- Camera: for video calls, and to take a photo you want to send (for example your palm or a product).
- Microphone: for audio and video calls.
- Location: only when you choose to fill in your address from where you are. We do not follow your location in the background.
- Notifications: for calls, bookings, orders, and your daily report.
You can say no, or change this later in your phone's settings. Only the feature that needs it will stop working.

# How we use it
- To create your account and log you in with an OTP.
- To prepare your Kundli, matches, horoscope and reports.
- To connect you with astrologers by chat, audio or video.
- To take payments, give refunds and deliver orders.
- To send you booking and order updates and the messages you have chosen to get.
- To answer your questions, prevent fraud and misuse, and improve the App.

# Calls and chats
- We do not record audio or video calls. We keep only who called, when and for how long.
- Chat messages are saved so that you and the astrologer can read them again, and so that we can look into a complaint.

# AI features
- When you use Samadhan AI, a palm reading or a partner sketch, your question or photo and the birth details needed for the answer are sent to an AI service that prepares the answer for us.
- Your palm photo is used for the reading only. We do not save the photo.
- AI answers can be wrong. Please do not use them for medical, legal or money decisions.

# Who can see your data
- The astrologer you book sees your name, birth details and your chat. Your mobile number is shown to them only after they accept the booking.
- A seller and the courier see the name, address and mobile number needed to deliver your order.
- Our team sees what is needed to help you and to run the App.
- Companies that work for us get only what their job needs: payments (Razorpay), calls, SMS, notifications (Google Firebase), picture storage, maps, translation and AI services. Some of them may handle data outside India.
- Government offices or courts, when the law requires it.
We do not sell your personal data.

# Links you share
If you share a Kundli as a link, anyone who has the link can open it. Such a link stops working after 30 days.

# How long we keep it
- Your account data is kept while your account is open.
- Bills, orders and payment records are kept for as long as tax and other laws require.

# Your choices and rights
- See and correct your details in Profile.
- Turn notifications off in your phone's settings.
- Ask us what data we have about you, or ask us to correct or delete it.
- Delete your account at any time: open Profile and choose Delete account.

# When you delete your account
- Erased: name, mobile number, photo, birth details, family members, addresses, saved Kundlis, sketches, palm readings and AI chats.
- Kept without your name: past bookings, orders and payments, because we need them for our accounts.
- Any balance left in your wallet cannot be used afterwards.

# Children
The App is for people who are 18 or older. A parent may add a child's birth details for a Kundli. If you think a child has opened an account, tell us and we will delete it.

# Security
Data travels between the App and our server over an encrypted connection. No system is completely safe, so please never share your OTP with anyone. Our team will never ask for it.

# Changes to this policy
We may update this policy. The newest version is always on this page, and we will tell you in the App about important changes.

# Contact and complaints
For any question or complaint about your data, write to us or call us:
${CONTACT}
`;

export const PARTNER_PRIVACY = `
This policy is for astrologers and vendors who work with Astro Samadhan. It explains what we collect about you, why we need it, who can see it and what you can do about it.

# What we collect
- Profile: name, mobile number, email, photo, city, experience, languages, specialisation, certificates, services, prices and timings.
- Identity and bank documents: PAN, Aadhaar, and bank account for payouts. For vendors also GST and proof of business.
- Selfies of astrologers: one after login and one when you go online or offline, so that we know it is really you.
- Work: bookings, chat messages, call times and length, live sessions, ratings and reviews.
- For those who sell: products, orders and the pickup address.
- Money: earnings, commission, withdrawals and plans you buy.
- Device details: what is needed to run the app safely, and a notification token if you allow notifications.

# Permissions the app asks for
- Camera: for video calls, live sessions, selfies and photos of documents or products.
- Microphone: for audio and video calls and live sessions.
- Location: only when you choose to set your address or pickup place from where you are. We do not follow your location in the background.
- Notifications: for new bookings, calls and orders. Without them you can miss a customer.

# How we use it
- To check who you are and approve your account.
- To show your profile, services and products to customers.
- To bring you bookings, calls and orders.
- To work out your earnings and pay you.
- To look into complaints, prevent fraud and follow tax and other laws.

# What customers see
- Your name, photo, city, experience, languages, specialisation, services, prices, ratings and products.
- They do not see your identity documents, your bank details or your selfies.

# Your documents and selfies
- They are encrypted before they are stored.
- Only our admin team can open them, to check your account. You can open your own documents.

# Who else gets your data
- Companies that work for us get only what their job needs: payments and payouts, calls, SMS, notifications (Google Firebase), file storage, maps, translation and courier services. Some of them may handle data outside India.
- Government offices or courts, when the law requires it.
We do not sell your personal data.

# Your customers' data
- You see a customer's birth details and, after you accept the booking, their mobile number. For an order you see the delivery details.
- Use them only for that consultation or order. Do not save them elsewhere, share them, or contact the customer for anything else.
- Misuse can lead to your account being closed.

# Calls and chats
We do not record audio or video calls. We keep only who called, when and for how long. Chat messages are saved, so that we can look into a complaint.

# How long we keep it
Your data is kept while your account is open. Bills, payout and tax records are kept for as long as the law requires.

# Your choices and rights
- See and correct your details in Profile. Changed documents are checked again.
- Ask us what data we have about you, or ask us to correct or delete it.
- Delete your account at any time: open Profile and choose Delete account.

# When you delete your account
- Erased: your profile, photo, documents, services and timings. Your products are hidden.
- Kept: past bills and payment records.
- Please withdraw your earnings first.

# Security
Data travels between the app and our server over an encrypted connection. Never share your OTP with anyone. Our team will never ask for it.

# Changes to this policy
We may update this policy. The newest version is always on this page, and we will tell you in the app about important changes.

# Contact and complaints
For any question or complaint about your data, write to us or call us:
${CONTACT}
`;

export const CUSTOMER_SUPPORT = `
We are happy to help with consultations, payments, orders and your account.

# Talk to us
${CONTACT}
- In the App: open Help center and press "Send us a message". You can see our reply there.
Please tell us your registered mobile number and, if you have one, your booking or order number. Never send your OTP, PIN or card details to anyone.

# Consultations
- To start, open Astrologers, choose one and pick chat, audio or video. If they are offline, book a time for later.
- If the astrologer declines or does not answer your request, the full amount goes back to your wallet automatically.
- If a call was cut because of a technical problem, or you are not happy with a session, tell us within 48 hours so that we can check it.

# Wallet and payments
- Money was taken but your wallet did not change: wait a few minutes and open Wallet again. If it is still missing, send us the payment ID, the date and the amount.
- You can see every top-up, payment and refund in Wallet.

# Orders and returns
- Follow your order in My orders.
- You can cancel an order before it is shipped.
- For a damaged, wrong or missing product, open the order and send us a photo. The return period is shown with the product.

# Kundli and reports
- If a Kundli looks wrong, first check the date, time and place of birth. A few minutes can change the Ascendant.
- To download the PDF, open the Kundli or the match and press Download PDF.

# Login and language
- No OTP: check the number and your network, wait a minute and ask for it again.
- To change the language, open the menu and choose Change language.

# Delete account
- Open Profile, choose Delete account, type DELETE and confirm.
- Your profile, photo, birth details, family members, addresses and AI chats are erased for good. Any wallet balance cannot be used afterwards. Past orders and payments are kept without your name for our records.
- If you cannot log in, write to us from your registered email or call us from your registered number, and we will help you.
`;

export const PARTNER_SUPPORT = `
Help for astrologers and vendors: joining, bookings, orders, payouts and your account.

# Talk to us
${CONTACT}
Please tell us your registered mobile number and, if you have one, the booking or order number. Never send your OTP or bank PIN to anyone.

# Joining and approval
- Choose astrologer or vendor, log in with your mobile number and fill in your details and documents.
- Our team checks every new account. You can take bookings or sell only after it is approved.
- If you change your documents later, they are checked again.
- One mobile number can be used for one account: astrologer or vendor.

# For astrologers
- Turn yourself online to get requests. The app asks for a selfie at that time.
- Allow notifications and keep the app's sound on, so that you do not miss a call.
- Accept a request quickly. If you do not answer, the customer's money goes back to them.
- Change your prices, services and timings in Profile.

# For vendors
- Add and change products in Products. Our team checks a product before customers see it.
- Pack the order as soon as it arrives in Orders and keep its status up to date.
- Keep your pickup address correct in Profile, or the courier cannot collect the parcel.

# Earnings and payouts
- Open Earnings to see what you earned, our commission and what will be paid to you.
- Ask for a withdrawal there once you have reached the minimum amount.
- If a payout is late or the amount looks wrong, send us the date and the amount. Also check that your bank details are correct.

# Calls and technical problems
- No sound or picture: allow camera and microphone for the app in your phone's settings and check your internet.
- No OTP: check the number and your network, wait a minute and ask for it again.

# Delete account
- Withdraw your earnings first. Then open Profile, choose Delete account, type DELETE and confirm.
- Your profile, photo, documents, services and timings are erased and your products are hidden. Past bills are kept.
- If you cannot log in, write to us from your registered email or call us from your registered number, and we will help you.
`;
