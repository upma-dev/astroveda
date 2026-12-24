/** Every client with all their details and wallet movements, as one Excel file for the admin. */
import ExcelJS from 'exceljs';
import mongoose from 'mongoose';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { Customer } from '../models/customer.model.js';
import { Transaction } from '../models/finance.model.js';
import { Order } from '../../../ecommerce/admin/models/order.model.js';

// Excel has no time zones: move the moment so it shows India time
const ist = (d) => (d ? new Date(new Date(d).getTime() + 5.5 * 3_600_000) : '');
const col = (header, width = 18, numFmt) => ({ header, width, ...(numFmt && { style: { numFmt } }) });
const WHEN = 'dd-mm-yyyy hh:mm';
const RUPEES = '#,##0.00';

const sheet = (book, name, columns, rows) => {
  const s = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
  s.columns = columns;
  s.addRows(rows);
  s.getRow(1).font = { bold: true };
  s.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
};

export async function customerWorkbook() {
  const [people, money, orders, sessions] = await Promise.all([
    Customer.find({ status: { $ne: 'deleted' } }).sort({ createdAt: -1 }).lean(),
    Transaction.find().sort({ createdAt: -1 }).lean(),
    Order.aggregate([{ $group: { _id: '$customer', n: { $sum: 1 } } }]),
    // for people who logged in before the login time was saved: their newest session
    mongoose.models.RefreshToken.aggregate([{ $match: { role: 'USER' } }, { $group: { _id: '$sub', at: { $max: '$createdAt' } } }]),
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

  const book = new ExcelJS.Workbook();
  sheet(book, 'Clients', [
    col('Name', 24), col('Mobile no.', 16), col('Email', 28), col('Gender', 10), col('Date of birth', 14), col('Birth time', 11), col('Birth place', 24), col('City', 18),
    col('Wallet balance (Rs)', 20, RUPEES), col('Money added (Rs)', 18, RUPEES), col('Money spent (Rs)', 18, RUPEES), col('Consultations', 14), col('Shop orders', 13),
    col('Status', 10), col('Registered on', 18, WHEN), col('Last login', 18, WHEN), col('Last active', 18, WHEN), col('Language', 10), col('Interests', 30), col('Addresses', 50), col('Family members', 50), col('Other answers', 40),
  ], people.map((p) => {
    const id = String(p._id);
    return [
      p.name, p.phone, p.email || '', p.gender, p.dob, p.birthTime, p.birthPlace, p.city || p.addresses?.find((a) => a.city)?.city || '',
      p.walletBalance || 0, added.get(id) || 0, spent.get(id) || 0, p.bookingsCount || 0, ordersOf.get(id) || 0,
      p.status, ist(p.createdAt), ist(p.lastLoginAt || sessionOf.get(id)), ist(p.lastActiveAt || sessionOf.get(id)), p.language, (p.interests || []).join(', '),
      (p.addresses || []).map((a) => [a.label, a.line, a.city, a.pincode].filter(Boolean).join(', ')).join(' | '),
      (p.familyMembers || []).map((f) => [f.name, f.relation, f.dob, f.birthTime, f.birthPlace].filter(Boolean).join(', ')).join(' | '),
      Object.entries(p.extraAnswers || {}).map(([k, v]) => `${k.replace(/^custom_/, '')}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | '),
    ];
  }));
  sheet(book, 'Transactions', [
    col('Date', 18, WHEN), col('Txn ID', 20), col('Name', 24), col('Mobile no.', 16), col('Type', 16), col('Method', 10), col('Amount (Rs)', 14, RUPEES), col('Status', 10), col('Details', 50),
  ], money.map((t) => [ist(t.createdAt), t.txnId, t.customerName, phoneOf.get(String(t.customer)) || '', t.type, t.method, t.amount, t.status, t.reference]));
  return book;
}

export const exportCustomers = asyncHandler(async (_req, res) => {
  const bytes = await (await customerWorkbook()).xlsx.writeBuffer();
  res.set({ 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="clients.xlsx"', 'Cache-Control': 'no-store' }).send(Buffer.from(bytes));
});
