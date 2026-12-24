/** Every client with all their details and wallet movements, as one Excel file for the admin. */
import ExcelJS from 'exceljs';
import mongoose from 'mongoose';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { Customer } from '../models/customer.model.js';
import { Transaction } from '../models/finance.model.js';
import { Order } from '../../../ecommerce/admin/models/order.model.js';
import { getPricing } from '../../../../core/pricing/pricing.service.js';

// Excel has no time zones: move the moment so it shows India time
const ist = (d) => (d ? new Date(new Date(d).getTime() + 5.5 * 3_600_000) : null);
const day = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(`${s}T00:00:00Z`) : s || null);
const clock = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? `${String(m[1] % 12 || 12).padStart(2, '0')}:${m[2]} ${m[1] >= 12 ? 'PM' : 'AM'}` : t || null; };
// written with spaces, so Excel reads it as a phone number and shows no "number stored as text" mark
const mobile = (p) => String(p || '').replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3');
const word = (v) => (v ? String(v).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : null);
const TYPES = { wallet_topup: 'Wallet top-up', consultation: 'Consultation', report: 'Report / AI service', order: 'Shop order', refund: 'Refund', subscription: 'Subscription' };
const LANGS = new Intl.DisplayNames(['en'], { type: 'language' });
const language = (code) => { try { return code ? LANGS.of(code) : null; } catch { return code; } };

const col = (header, width = 18, extra = {}) => ({ header, width, ...extra });
const DATE = { fmt: 'dd-mm-yyyy', align: 'center' };
const WHEN = { fmt: 'dd-mm-yyyy  hh:mm AM/PM', align: 'center' };
const RUPEES = { fmt: '"₹" #,##,##0.00', align: 'right', total: true };
const COUNT = { align: 'center', total: true };
const MID = { align: 'center' };

const NAVY = 'FF1E1B4B';
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const line = { style: 'thin', color: { argb: 'FFCBD5E1' } };
const BORDER = { top: line, bottom: line, left: line, right: line };
const HEAD = 4; // title, date, blank, then the column headings

/** A report sheet: title, date, headings, numbered rows with borders, and totals under the money and count columns. */
const sheet = (book, name, title, columns, rows) => {
  const all = [col('S. No.', 8, MID), ...columns];
  const s = book.addWorksheet(name, {
    views: [{ state: 'frozen', xSplit: 2, ySplit: HEAD, showGridLines: false }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${HEAD}:${HEAD}` },
    headerFooter: { oddFooter: '&LConfidential&RPage &P of &N' },
  });
  s.columns = all.map((c) => ({ width: c.width }));
  const heading = (row, text, font, height) => {
    s.getCell(row, 1).value = text;
    s.getCell(row, 1).font = font;
    s.getRow(row).height = height;
  };
  heading(1, title, { size: 16, bold: true, color: { argb: NAVY } }, 24);
  heading(2, `Generated on ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' })}  |  Total records: ${rows.length}`, { size: 10, italic: true, color: { argb: 'FF475569' } }, 16);

  const paint = (rowNo, values, style) => {
    const row = s.getRow(rowNo);
    all.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      const v = values[i];
      const empty = v === null || v === undefined || v === '';
      cell.value = empty ? '-' : v;
      cell.border = BORDER;
      cell.alignment = { vertical: 'middle', wrapText: true, horizontal: empty ? 'center' : c.align || 'left' };
      if (c.fmt) cell.numFmt = c.fmt;
      style?.(cell);
    });
    return row;
  };
  paint(HEAD, all.map((c) => c.header), (cell) => {
    cell.fill = fill(NAVY);
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  }).height = 28;
  rows.forEach((values, n) => paint(HEAD + 1 + n, [n + 1, ...values], n % 2 ? (cell) => { cell.fill = fill('FFF1F5F9'); } : undefined));

  const last = HEAD + rows.length;
  s.autoFilter = { from: { row: HEAD, column: 1 }, to: { row: last, column: all.length } };
  if (rows.length && all.some((c) => c.total)) {
    // one blank row keeps the totals out of sorting and filtering
    paint(last + 2, all.map((c, i) => (c.total ? rows.reduce((sum, r) => sum + (Number(r[i - 1]) || 0), 0) : i === 1 ? 'TOTAL' : null)), (cell) => {
      if (cell.value === '-') cell.value = null;
      cell.font = { bold: true };
      cell.fill = fill('FFFDE68A');
    });
  }
};

export async function customerWorkbook() {
  const [people, money, orders, sessions, pricing] = await Promise.all([
    Customer.find({ status: { $ne: 'deleted' } }).sort({ createdAt: -1 }).lean(),
    Transaction.find().sort({ createdAt: -1 }).lean(),
    Order.aggregate([{ $group: { _id: '$customer', n: { $sum: 1 } } }]),
    // for people who logged in before the login time was saved: their newest session
    mongoose.models.RefreshToken.aggregate([{ $match: { role: 'USER' } }, { $group: { _id: '$sub', at: { $max: '$createdAt' } } }]),
    getPricing(),
  ]);
  const ordersOf = new Map(orders.map((o) => [String(o._id), o.n]));
  const sessionOf = new Map(sessions.map((s) => [s._id, s.at]));
  const added = new Map();
  const spent = new Map();
  for (const t of money) {
    if (t.status !== 'success' || !t.customer) continue;
    const into = t.type === 'wallet_topup' ? added : t.type === 'refund' ? null : spent;
    into?.set(String(t.customer), (into.get(String(t.customer)) || 0) + t.amount);
  }
  const phoneOf = new Map(people.map((p) => [String(p._id), p.phone]));
  const business = pricing.business.name;

  const book = new ExcelJS.Workbook();
  book.creator = business;
  sheet(book, 'Clients', `${business} - Client Details Report`, [
    col('Client Name', 24), col('Mobile Number', 18, MID), col('Email Address', 30), col('Gender', 10, MID), col('Date of Birth', 15, DATE), col('Time of Birth', 13, MID), col('Place of Birth', 28), col('City', 18),
    col('Wallet Balance', 17, RUPEES), col('Total Amount Added', 18, RUPEES), col('Total Amount Spent', 18, RUPEES), col('Consultations', 15, COUNT), col('Shop Orders', 13, COUNT),
    col('Account Status', 12, MID), col('Registration Date', 22, WHEN), col('Last Login', 22, WHEN), col('Last Active', 22, WHEN), col('Preferred Language', 14, MID), col('Areas of Interest', 30), col('Addresses', 45), col('Family Members', 45), col('Additional Information', 40),
  ], people.map((p) => {
    const id = String(p._id);
    return [
      p.name, mobile(p.phone), p.email, word(p.gender), day(p.dob), clock(p.birthTime), p.birthPlace, p.city || p.addresses?.find((a) => a.city)?.city,
      p.walletBalance || 0, added.get(id) || 0, spent.get(id) || 0, p.bookingsCount || 0, ordersOf.get(id) || 0,
      word(p.status), ist(p.createdAt), ist(p.lastLoginAt || sessionOf.get(id)), ist(p.lastActiveAt || sessionOf.get(id)), language(p.language), (p.interests || []).join(', '),
      (p.addresses || []).map((a) => [a.label, a.line, a.city, a.pincode].map((x) => String(x || '').trim()).filter(Boolean).join(', ')).join('\n'),
      (p.familyMembers || []).map((f) => [f.name, f.relation, f.dob, clock(f.birthTime), f.birthPlace].filter(Boolean).join(', ')).join('\n'),
      Object.entries(p.extraAnswers || {}).map(([k, v]) => `${word(k.replace(/^custom_/, ''))}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n'),
    ];
  }));
  sheet(book, 'Transactions', `${business} - Transaction Report`, [
    col('Date and Time', 22, WHEN), col('Transaction ID', 20, MID), col('Client Name', 24), col('Mobile Number', 18, MID), col('Transaction Type', 20), col('Payment Method', 16, MID), col('Amount', 16, { fmt: RUPEES.fmt, align: 'right' }), col('Status', 12, MID), col('Description', 60),
  ], money.map((t) => [ist(t.createdAt), t.txnId, t.customerName, mobile(phoneOf.get(String(t.customer))), TYPES[t.type] || word(t.type), word(t.method), t.amount, word(t.status), t.reference]));
  return book;
}

export const exportCustomers = asyncHandler(async (_req, res) => {
  const bytes = await (await customerWorkbook()).xlsx.writeBuffer();
  res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="clients.xlsx"', 'Cache-Control': 'no-store' }).send(Buffer.from(bytes));
});
