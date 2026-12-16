// Development-only demo data so every screen (admin, user app, vendor app) has something to show.
// Safe to run repeatedly: catalogue data is upserted by a natural key, bookings/orders/transactions are only
// created once. Images live in Frontend/public/seed (served by the frontend as /seed/...).
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Customer } from '../src/modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../src/modules/astrology/admin/models/astrologer.model.js';
import { AstroCategory } from '../src/modules/astrology/admin/models/astroCategory.model.js';
import { Booking } from '../src/modules/astrology/admin/models/booking.model.js';
import { Dispute } from '../src/modules/astrology/admin/models/dispute.model.js';
import { Complaint } from '../src/modules/astrology/admin/models/complaint.model.js';
import { AstroService, Horoscope, AstroReport } from '../src/modules/astrology/admin/models/astroContent.model.js';
import { Transaction, Payout } from '../src/modules/astrology/admin/models/finance.model.js';
import { Banner } from '../src/modules/astrology/admin/models/marketing.model.js';
import { ProductCategory, Product, Coupon } from '../src/modules/ecommerce/admin/models/catalog.model.js';
import { Order } from '../src/modules/ecommerce/admin/models/order.model.js';

if (config.nodeEnv === 'production') {
  console.error('Refusing to seed demo data in production.');
  process.exit(1);
}

const A = (f) => `/seed/astrologers/${f}`;
const S = (f) => `/seed/store/${f}`;
// Creates a record only when it is missing and NEVER overwrites an existing one: whatever the admin has changed since
// (approvals, prices, stock, banner text …) must survive running the seed again.
const upsert = (Model, filter, data) => Model.findOneAndUpdate(filter, { $setOnInsert: data }, { upsert: true, new: true, setDefaultsOnInsert: true });

await connectDB();

// ---------- astrology catalogue ----------
const catNames = ['Kundli Analysis', 'Horoscope Reading', 'Marriage Compatibility', 'Career & Business Guidance', 'Numerology', 'Vastu Consultancy'];
for (const name of catNames) await upsert(AstroCategory, { name }, { name, active: true });

const people = [
  { name: 'Pt. Rajesh Sharma', phone: '+919811100001', category: catNames[0], experience: 15, languages: 'Hindi, English', consultationCharge: 25, rating: 4.8, totalConsultations: 1240, isOnline: true, status: 'approved', imageUrl: A('rajesh-sharma.jpg'), bio: 'Vedic astrologer specialising in Kundli analysis, dasha predictions and remedies. 15 years of guiding families through career, health and marriage decisions.', servicesOffered: ['Kundli Analysis', 'Horoscope Reading'] },
  { name: 'Dr. Meera Iyer', phone: '+919811100002', category: catNames[4], experience: 9, languages: 'English, Tamil, Hindi', consultationCharge: 18, rating: 4.6, totalConsultations: 760, isOnline: true, status: 'approved', imageUrl: A('meera-iyer.jpg'), bio: 'Numerology and name-correction expert. Practical, easy-to-follow guidance for business names, lucky numbers and life path.', servicesOffered: ['Numerology'] },
  { name: 'Acharya Anand Joshi', phone: '+919811100003', category: catNames[5], experience: 20, languages: 'Hindi, Sanskrit', consultationCharge: 40, commissionPercent: 18, rating: 4.9, totalConsultations: 2105, isOnline: false, status: 'approved', imageUrl: A('anand-joshi.jpg'), bio: 'Vastu Shastra consultant for homes, offices and factories. Known for simple, non-demolition remedies.', servicesOffered: ['Vastu Consultancy'] },
  { name: 'Kavita Nair', phone: '+919811100004', category: catNames[2], experience: 7, languages: 'Hindi, Malayalam', consultationCharge: 15, commissionPercent: 22, rating: 4.4, totalConsultations: 410, isOnline: true, status: 'approved', imageUrl: A('kavita-nair.jpg'), bio: 'Kundli matching and relationship counselling with a compassionate, modern approach.', servicesOffered: ['Marriage Compatibility'] },
  { name: 'Swami Devananda', phone: '+919811100005', category: catNames[1], experience: 25, languages: 'Hindi, English, Sanskrit', consultationCharge: 55, rating: 4.9, totalConsultations: 3320, isOnline: true, status: 'approved', imageUrl: A('swami-devananda.jpg'), bio: 'Spiritual guide and Vedic scholar. Daily, monthly and yearly horoscope readings, mantra and puja guidance.', servicesOffered: ['Horoscope Reading', 'Kundli Analysis'] },
  { name: 'Sunita Verma', phone: '+919811100006', category: catNames[3], experience: 12, languages: 'Hindi', consultationCharge: 30, rating: 4.7, totalConsultations: 980, isOnline: false, status: 'approved', imageUrl: A('sunita-verma.jpg'), bio: 'Career and business astrologer. Timing of job changes, startups and investments through dasha and transit analysis.', servicesOffered: ['Career & Business Guidance'] },
  { name: 'Shree Gems & Rudraksha Store', phone: '+919811100008', accountType: 'vendor', category: '', experience: 0, languages: 'Hindi, English', consultationCharge: 0, rating: 0, status: 'approved', imageUrl: S('rudraksha-mala.jpg'), bio: 'Certified gemstones, rudraksha and puja items. A product-only vendor: no consultations.' },
  { name: 'Rohan Applicant', phone: '+919811100007', category: catNames[0], experience: 4, languages: 'Hindi, English', consultationCharge: 12, rating: 0, status: 'pending', imageUrl: A('new-applicant.jpg'), bio: 'New applicant awaiting admin verification.' },
];
const astro = [];
for (const p of people) astro.push(await upsert(Astrologer, { phone: p.phone }, { accountType: 'astrologer', ...p }));
const byName = (n) => astro.find((a) => a.name.includes(n));

for (const [i, s] of [
  ['Horoscope Reading', 399, 'yearly-horoscope.jpg', 'Daily, monthly and yearly', catNames[1], 'horoscope'],
  ['Palmistry', 349, 'career-report.jpg', 'Read your palm lines', catNames[0], 'palmistry'],
  ['Kundli Matching', 799, 'marriage-report.jpg', 'Kundli matching and manglik', catNames[2], 'kundli'],
  ['Gemstone Advice', 599, 'blue-sapphire.jpg', 'Right stone for your chart', catNames[0], 'gemstone'],
  ['Vastu Consultation', 1499, 'lakshmi-puja.jpg', 'Home, shop and office', catNames[5], 'vastu'],
  ['Kundli Analysis', 499, 'kundli-report.jpg', 'Birth chart and dasha reading', catNames[0], 'kundli'],
  ['Career & Business Guidance', 699, 'career-report.jpg', 'Right time for job or startup', catNames[3], 'career'],
  ['Numerology', 299, 'wealth-report.jpg', 'Lucky numbers and name correction', catNames[4], 'numerology'],
].entries()) {
  await upsert(AstroService, { name: s[0] }, { name: s[0], type: 'Consultation', price: s[1], imageUrl: '', tagline: s[3], category: s[4], icon: s[5], sortOrder: i + 1, active: true });
}

// Every service tile in the user app shows a photo. Fill a default for any service that has none yet
// (never overwrites a photo the admin already set); the admin can replace them in Services.
const SERVICE_PHOTOS = [
  [/palm/i, 'navagraha-puja.jpg'], [/gem|stone/i, 'gemstone-report.jpg'], [/vastu/i, 'lakshmi-puja.jpg'], [/match|marri/i, 'marriage-report.jpg'],
  [/career|business|job/i, 'career-report.jpg'], [/numer|number/i, 'wealth-report.jpg'], [/health/i, 'health-report.jpg'],
  [/horoscope|year/i, 'yearly-horoscope.jpg'], [/kundli|birth|chart|tarot/i, 'kundli-report.jpg'],
];
for (const svc of await AstroService.find({ $or: [{ imageUrl: '' }, { imageUrl: { $exists: false } }] })) {
  const hit = SERVICE_PHOTOS.find(([rx]) => rx.test(svc.name));
  await AstroService.updateOne({ _id: svc._id }, { $set: { imageUrl: S(hit ? hit[1] : 'kundli-report.jpg') } });
  console.log('  service photo set:', svc.name, '->', hit ? hit[1] : 'kundli-report.jpg');
}

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const today = new Date().toISOString().slice(0, 10);
const daily = [
  'A bold decision at work pays off. Trust your instincts before noon.', 'Financial clarity arrives by evening. Avoid lending money today.',
  'Conversations open new doors. A message from an old friend brings good news.', 'Spend time with family. Your emotional strength helps someone close.',
  'Leadership shines today. Step forward when the team needs direction.', 'Small details matter. A pending task finally gets completed.',
  'Balance is the key. A partnership discussion goes in your favour.', 'Deep focus brings results. Avoid arguments after sunset.',
  'Travel or learning plans take shape. Say yes to a fresh opportunity.', 'Discipline rewards you. A senior appreciates your steady effort.',
  'Creative ideas flow. Share them, because someone is ready to support you.', 'Rest and reflect. Meditation brings clarity on a long-standing doubt.',
];
for (const [i, sign] of SIGNS.entries()) {
  await upsert(Horoscope, { sign, period: 'daily', publishDate: today }, { sign, period: 'daily', publishDate: today, content: daily[i] });
  await upsert(Horoscope, { sign, period: 'weekly' }, { sign, period: 'weekly', publishDate: today, content: `This week favours steady progress for ${sign}. Keep routines, avoid impulsive spending and take a short break by the weekend.` });
  await upsert(Horoscope, { sign, period: 'monthly' }, { sign, period: 'monthly', publishDate: today, content: `A growth-oriented month for ${sign}: relationships deepen in the second week and career recognition follows by month end.` });
}

for (const r of [
  ['Full Kundli Report', 32, 599, 'kundli-report.jpg', 'Detailed birth chart, dasha periods, planetary strengths and remedies.', 412],
  ['Career Forecast 2027', 18, 399, 'career-report.jpg', 'Best periods for job change, promotion and business launch.', 268],
  ['Marriage Match Report', 22, 449, 'marriage-report.jpg', 'Ashtakoota gun milan, manglik check and compatibility score.', 190],
  ['Health & Wellness Report', 16, 349, 'health-report.jpg', 'Health tendencies by planetary placement with preventive remedies.', 120],
  ['Wealth & Finance Report', 20, 449, 'wealth-report.jpg', 'Income, savings and investment timing based on your chart.', 215],
  ['Gemstone Recommendation', 12, 299, 'gemstone-report.jpg', 'Which gemstone suits you, with weight, metal and wearing day.', 330],
  ['Yearly Horoscope 2027', 24, 499, 'yearly-horoscope.jpg', 'Month-by-month predictions for the whole year.', 305],
]) {
  await upsert(AstroReport, { name: r[0] }, { name: r[0], pages: r[1], price: r[2], imageUrl: S(r[3]), description: r[4], purchases: r[5], active: true });
}

// ---------- banners ----------
// Hero posters of the user app (artwork in Frontend/public/seed/posters). Admins edit/replace them in Admin > Banners.
const P = (f) => `/seed/posters/${f}`;
await Banner.deleteMany({ title: 'Festive Special: 30% off' }); // older demo banner that used a photo
for (const b of [
  { title: 'Discover Your Life Path', subtitle: 'Get expert astrological guidance for a better tomorrow.', cta: 'Talk to Astrologer', placement: 'home', sortOrder: 1, imageUrl: P('life-path.svg'), link: '/user/astrology/astrologers' },
  { title: 'Free Kundli for new users', subtitle: 'Talk to a verified astrologer and get your first reading at half price', cta: 'Consult now', placement: 'astrology', sortOrder: 2, imageUrl: P('free-kundli.svg'), link: '/user/astrology/astrologers' },
  { title: 'Know your year ahead', subtitle: 'Personalised Yearly Horoscope 2027 report in PDF', cta: 'Explore', placement: 'astrology', sortOrder: 3, imageUrl: P('year-ahead.svg'), link: '/user/astrology' },
  { title: 'Energised Gemstones & Rudraksha', subtitle: 'Certified, lab-tested and delivered to your door', cta: 'Shop now', placement: 'ecommerce', sortOrder: 1, imageUrl: P('gemstones.svg'), link: '/user/shop' },
  { title: 'Puja essentials, delivered', subtitle: 'Complete samagri kits for Lakshmi and Navagraha puja', cta: 'View kits', placement: 'ecommerce', sortOrder: 2, imageUrl: P('puja.svg'), link: '/user/shop' },
]) await upsert(Banner, { title: b.title }, { ...b, active: true });

// ---------- shop ----------
const cats = {};
for (const [name, img] of [['Gemstones', 'blue-sapphire.jpg'], ['Rudraksha & Malas', 'rudraksha-mala.jpg'], ['Bracelets', 'amethyst-bracelet.jpg'], ['Pooja Samagri', 'lakshmi-puja.jpg'], ['Diyas & Daan', 'deep-daan.jpg']]) {
  cats[name] = await upsert(ProductCategory, { name }, { name, imageUrl: S(img), active: true });
}
const shop = byName('Shree Gems') // the demo vendor: the only seller of products
const rajesh = byName('Rajesh'), meera = byName('Meera'), anand = byName('Anand');
for (const p of [
  { sku: 'GEM-NEL-4', name: 'Blue Sapphire (Neelam) 4 ct', cat: 'Gemstones', price: 14500, mrp: 18000, stock: 6, img: 'blue-sapphire.jpg', vendor: shop, desc: 'Natural certified Neelam, ideal for Saturn remedies. Comes with lab certificate.' },
  { sku: 'RUD-5M', name: '5 Mukhi Rudraksha Mala (108 beads)', cat: 'Rudraksha & Malas', price: 1200, mrp: 1600, stock: 54, img: 'rudraksha-mala.jpg', vendor: null, desc: 'Original Nepal 5 Mukhi rudraksha, energised on Monday.' },
  { sku: 'BRC-AMT', name: 'Amethyst Healing Bracelet', cat: 'Bracelets', price: 899, mrp: 1299, stock: 40, img: 'amethyst-bracelet.jpg', vendor: shop, desc: 'Natural amethyst beads for calm, focus and better sleep.' },
  { sku: 'POO-LAK', name: 'Lakshmi Puja Samagri Kit', cat: 'Pooja Samagri', price: 450, mrp: 600, stock: 120, img: 'lakshmi-puja.jpg', vendor: null, desc: 'Everything for Lakshmi puja: roli, moli, kumkum, camphor, incense and more.' },
  { sku: 'POO-NAV', name: 'Navagraha Puja Kit', cat: 'Pooja Samagri', price: 1100, mrp: 1500, stock: 35, img: 'navagraha-puja.jpg', vendor: shop, desc: 'Nine-planet puja kit with samagri and mantra booklet.' },
  { sku: 'DIY-DEE', name: 'Brass Deep (Diya) Set of 5', cat: 'Diyas & Daan', price: 650, mrp: 850, stock: 80, img: 'deep-daan.jpg', vendor: null, desc: 'Handcrafted brass diyas for daily aarti and festivals.' },
]) {
  await upsert(Product, { sku: p.sku }, {
    sku: p.sku, name: p.name, category: cats[p.cat]._id, price: p.price, mrp: p.mrp, stock: p.stock, imageUrl: S(p.img), description: p.desc,
    vendorId: p.vendor?._id ?? null, vendorName: p.vendor?.name || 'Admin Store', approval: 'approved', active: true,
  });
}
await upsert(Product, { sku: 'YAN-SHR' }, { sku: 'YAN-SHR', name: 'Shree Yantra (Copper)', category: cats['Pooja Samagri']._id, price: 950, mrp: 1200, stock: 3, imageUrl: S('navagraha-puja.jpg'), vendorId: shop._id, vendorName: shop.name, approval: 'pending', active: true, description: 'Awaiting admin approval.' });

for (const c of [{ code: 'DIWALI30', type: 'percent', value: 30, uses: 214 }, { code: 'FIRST100', type: 'flat', value: 100, uses: 530 }]) await upsert(Coupon, { code: c.code }, { ...c, active: true });

// ---------- operational demo (only once) ----------
// Fake users, bookings, orders and payments are created only when asked for (npm run seed:demo -- --with-operational),
// so a database that has been cleaned for real sign-ups never gets demo people back.
if (process.argv.includes('--with-operational') && (await Booking.countDocuments()) === 0) {
  const people2 = [
    ['Aarav Sharma', '+919876543210', 'Delhi', '1994-03-12', 1250, 8, 'active'], ['Priya Verma', '+919123456780', 'Mumbai', '1991-11-02', 320, 14, 'active'],
    ['Rohit Mehta', '+919988777665', 'Jaipur', '1988-07-25', 0, 2, 'blocked'], ['Sneha Iyer', '+919000011122', 'Chennai', '1996-01-19', 780, 5, 'active'],
    ['Kabir Singh', '+919700033344', 'Pune', '1985-09-30', 100, 0, 'inactive'],
  ];
  const customers = [];
  for (const [name, phone, city, dob, walletBalance, bookingsCount, status] of people2) customers.push(await upsert(Customer, { phone }, { name, phone, city, dob, walletBalance, bookingsCount, status }));

  const at = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };
  const bookings = await Booking.create([
    { customer: customers[0]._id, astrologer: rajesh._id, mode: 'video', scheduledAt: at(0, 18), durationMinutes: 30, amount: 750, paid: true, status: 'pending' },
    { customer: customers[1]._id, astrologer: meera._id, mode: 'chat', scheduledAt: at(0, 16), durationMinutes: 20, amount: 360, paid: true, status: 'accepted' },
    { customer: customers[3]._id, astrologer: byName('Sunita')._id, mode: 'audio', scheduledAt: at(-1, 11), durationMinutes: 30, amount: 900, paid: true, status: 'completed', rating: 5, review: 'Very accurate and patient.' },
    { customer: customers[2]._id, astrologer: byName('Kavita')._id, mode: 'chat', scheduledAt: at(-2, 20), durationMinutes: 15, amount: 225, status: 'cancelled' },
    { customer: customers[4]._id, astrologer: anand._id, mode: 'video', scheduledAt: at(-2, 10), durationMinutes: 30, amount: 1200, paid: true, status: 'completed' },
  ]);
  await Dispute.create([{ booking: bookings[4]._id, customer: customers[4]._id, reason: 'Astrologer joined late', amount: 1200 }]);
  await Complaint.create([
    { customer: customers[1]._id, subject: 'Call dropped mid-session', message: 'Audio disconnected twice.' },
    { customer: customers[3]._id, subject: 'Report PDF not downloading', status: 'resolved' },
  ]);

  const m = (n) => { const d = new Date(); d.setMonth(d.getMonth() - n); return d; };
  for (let i = 0; i < 6; i++) {
    await Transaction.create({ module: 'astrology', customer: customers[i % 5]._id, customerName: customers[i % 5].name, type: 'consultation', method: 'wallet', amount: 3000 + i * 900, status: 'success', createdAt: m(5 - i) });
    await Transaction.create({ module: 'ecommerce', customer: customers[i % 5]._id, customerName: customers[i % 5].name, type: 'order', method: 'razorpay', amount: 1500 + i * 700, status: 'success', createdAt: m(5 - i) });
  }
  await Transaction.create({ module: 'astrology', customer: customers[0]._id, customerName: 'Aarav Sharma', type: 'wallet_topup', method: 'razorpay', amount: 1000 });
  await Transaction.create({ module: 'astrology', customer: customers[2]._id, customerName: 'Rohit Mehta', type: 'wallet_topup', method: 'razorpay', amount: 500, status: 'failed' });

  await Payout.insertMany([
    { vendorId: rajesh._id, vendorName: rajesh.name, earned: 42000, commission: 8400, payable: 33600 },
    { vendorId: byName('Sunita')._id, vendorName: 'Sunita Verma', earned: 36500, commission: 7300, payable: 29200 },
    { vendorId: meera._id, vendorName: meera.name, earned: 28000, commission: 5600, payable: 22400, status: 'settled', settledAt: new Date() },
    { module: 'ecommerce', vendorId: anand._id, vendorName: anand.name, earned: 9500, commission: 950, payable: 8550 },
  ]);

  const prod = (sku) => Product.findOne({ sku });
  const ruby = await prod('GEM-NEL-4'), mala = await prod('RUD-5M'), kit = await prod('POO-LAK');
  const line = (p, qty = 1) => ({ product: p._id, name: p.name, qty, price: p.price });
  await Order.create([
    { customer: customers[0]._id, customerName: 'Aarav Sharma', customerPhone: customers[0].phone, address: 'Delhi', items: [line(ruby), line(mala)], subtotal: 15700, total: 15700, paymentStatus: 'paid', status: 'placed' },
    { customer: customers[1]._id, customerName: 'Priya Verma', customerPhone: customers[1].phone, address: 'Mumbai', items: [line(mala)], subtotal: 1200, shipping: 50, total: 1250, paymentMethod: 'cod', status: 'shipped', courier: 'Shiprocket', awb: 'SR123456' },
    { customer: customers[3]._id, customerName: 'Sneha Iyer', customerPhone: customers[3].phone, address: 'Chennai', items: [line(kit, 3)], subtotal: 1350, total: 1350, paymentStatus: 'paid', status: 'delivered' },
    { customer: customers[2]._id, customerName: 'Rohit Mehta', customerPhone: customers[2].phone, address: 'Jaipur', items: [line(kit)], subtotal: 450, total: 450, paymentStatus: 'paid', status: 'return_requested', returnReason: 'Damaged on arrival' },
  ]);
  console.log('Operational demo data created.');
} else {
  console.log('Operational demo data (users, bookings, orders) skipped. Add --with-operational to create it.');
}

console.log('Catalogue demo data ready (astrologers, services, horoscopes, reports, banners, products).');
await disconnectDB();
