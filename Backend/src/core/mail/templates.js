const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = (n) => `₹${(Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const money = inr;
export const fill = (tpl, vars) => String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));

/** The header photo travels inside the e-mail (mail.service attaches it), so it shows without a public website. */
export const PHOTO_CID = 'brandphoto';
/** The astrologer's own picture, for mails about a consultation with them. */
export const ASTRO_CID = 'astrophoto';
/** The app's logo in the mail's footer, and the spot where mail.service puts the download links. */
export const APP_CID = 'applogo';
/** A picture the admin put in one message; mail.service fills this spot (or leaves it empty). */
export const MSG_CID = 'msgimage';
export const MSG_IMAGE = '<!--msg-image-->';
export const APP_FOOTER = '<!--app-footer-->';

const footerBlock = ({ links, name }) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #e2e8f0"><tr><td style="padding:18px 24px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:14px"><img src="cid:${APP_CID}" width="56" height="56" alt="${esc(name)}" style="display:block;border-radius:12px"></td><td><div style="font-size:14px;font-weight:700;color:#1e1b4b">${esc(name)} app</div><div style="font-size:12px;color:#64748b;margin:2px 0 8px">Consult astrologers, chat and call, anytime.</div>${links.map(([label, url]) => `<a href="${esc(url)}" style="display:inline-block;background:#f59e0b;color:#1e1b4b;font-size:12px;font-weight:700;text-decoration:none;padding:7px 14px;border-radius:999px;margin-right:6px">${esc(label)}</a>`).join('')}</td></tr></table></td></tr></table>`;
export const appFooter = footerBlock;

/** What the person paid, in words: a free first consultation says so instead of showing a bare ₹0. */
export const paidText = (booking) => (booking.freeChat && !(booking.amount > 0) ? 'FREE (first consultation offer)' : inr(booking.amount));

const shell = (b, title, inner, photoCid = PHOTO_CID) => `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0">
<tr><td style="background:#1e1b4b;padding:20px 24px;color:#fff"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:14px"><img src="cid:${photoCid}" width="64" height="64" alt="" style="display:block;border-radius:${photoCid === PHOTO_CID ? '14px' : '50%'};border:2px solid #fbbf24"></td><td style="color:#fff"><div style="font-size:20px;font-weight:700">${esc(b.name)}</div><div style="font-size:12px;color:#c7d2fe;margin-top:2px">${esc(title)}</div></td></tr></table></td></tr>
<tr><td style="padding:24px">${inner}</td></tr>
<tr><td style="padding:0">${APP_FOOTER}</td></tr>
<tr><td style="padding:16px 24px;background:#f8fafc;font-size:11px;color:#64748b">${esc(b.name)}${b.address ? ` · ${esc(b.address)}` : ''}${b.gstin ? ` · GSTIN ${esc(b.gstin)}` : ''}${b.phone ? ` · ${esc(b.phone)}` : ''}<br>This is an automatically generated message.</td></tr>
</table></td></tr></table></body></html>`;

const row = (label, value, bold) => `<tr><td style="padding:6px 0;color:#475569;font-size:13px">${esc(label)}</td><td align="right" style="padding:6px 0;font-size:13px;${bold ? 'font-weight:700;font-size:15px;color:#1e1b4b' : ''}">${value}</td></tr>`;
const table = (rows) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #e2e8f0;margin-top:12px">${rows}</table>`;
const para = (t) => `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;white-space:pre-line">${esc(t)}</p>`;

/** The money lines of a consultation bill. A free or discounted session shows its full value and what was taken off, so the total makes sense. */
const billTail = (booking) => {
  const off = Number(booking.discountNet) || 0;
  const rows = [];
  if (off > 0) {
    rows.push(row('Session value', inr((Number(booking.baseAmount) || 0) + off)));
    rows.push(row(booking.freeChat ? 'First consultation offer (free)' : 'Discount', `− ${inr(off)}`));
  }
  // nothing was charged: no tax lines, they would only show zeros
  if (booking.amount > 0) {
    rows.push(row(booking.gstPercent > 0 && booking.gstInclusive === false ? 'Amount (before GST)' : 'Taxable value', inr(booking.baseAmount)));
    if (booking.gstPercent > 0) rows.push(row(`GST @ ${booking.gstPercent}%`, inr(booking.gst)));
  }
  rows.push(row('Total paid', booking.freeChat && !(booking.amount > 0) ? 'FREE' : inr(booking.amount), true));
  return rows;
};

/** Bill for a consultation: ₹/min × minutes, GST split, total paid. */
export const consultationBill = ({ business: b, booking, customerName, astrologerName, invoiceNo, final, bare, astrologerPhoto = false }) => {
  const rows = [
    row('Consultation', `${esc(astrologerName)} · ${esc(booking.mode)}`),
    row('Booking', esc(booking.bookingId)),
    row('Duration', `${booking.durationMinutes} min`),
    ...(booking.serviceName
      ? [row('Service', esc(booking.serviceName)), row('Astrologer charge', inr(booking.servicePrice)), ...(booking.platformFee > 0 ? [row('Platform fee', inr(booking.platformFee))] : []), ...(booking.extendedMinutes > 0 ? [row(`Extra ${booking.extendedMinutes} min`, inr(booking.baseAmount - booking.servicePrice - booking.platformFee))] : [])]
      : [row('Rate', `${inr(booking.ratePerMin)} / min`)]),
    ...billTail(booking),
  ].join('');
  const note = booking.freeChat ? `<p style="font-size:13px;color:#166534;background:#f0fdf4;border-radius:8px;padding:10px 12px;margin:14px 0 0">This was your first consultation on ${esc(b.name)}, so it was free. You paid nothing.</p>` : '';
  if (bare) return `${table(rows)}${note}${invoiceNo ? `<p style="font-size:12px;color:#64748b;margin-top:14px">Invoice no. ${esc(invoiceNo)}</p>` : ''}`;
  return shell(b, final ? `Tax invoice ${invoiceNo}` : 'Booking confirmation', `${para(`Hello ${customerName},`)}${para(final ? 'Your consultation is complete. Here is your bill.' : 'Your consultation is booked. Here is the price summary.')}${table(rows)}${final ? `<p style="font-size:12px;color:#64748b;margin-top:14px">Invoice no. ${esc(invoiceNo)}</p>` : ''}`, astrologerPhoto ? ASTRO_CID : PHOTO_CID);
};

export const orderBill = ({ business: b, order, invoiceNo, bare }) => {
  const items = order.items.map((i) => `<tr><td style="padding:6px 0;font-size:13px">${esc(i.name)}${i.variantLabel ? ` <span style="color:#64748b">(${esc(i.variantLabel)})</span>` : ''} × ${i.qty}</td><td align="right" style="font-size:13px">${inr(i.price * i.qty)}</td></tr>`).join('');
  const rows = [
    row('Items total', inr(order.subtotal)),
    ...(order.discount > 0 ? [row('Discount', `− ${inr(order.discount)}`)] : []),
    row('Delivery charge', order.shipping > 0 ? inr(order.shipping) : 'Free'),
    ...(order.codCharge > 0 ? [row('COD charge', inr(order.codCharge))] : []),
    ...(order.platformFee > 0 ? [row('Platform fee', inr(order.platformFee))] : []),
    ...(order.gst > 0 ? [row(`GST${order.gstInclusive ? ' (included in prices)' : ''}`, inr(order.gst))] : []),
    row('Total', inr(order.total), true),
  ].join('');
  const inner = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${items}</table>${table(rows)}<p style="font-size:12px;color:#64748b;margin-top:14px">Invoice no. ${esc(invoiceNo)} · Payment: ${esc(order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online')} · Deliver to: ${esc(order.address)}</p>`;
  if (bare) return inner;
  return shell(b, `Order ${order.orderId}`, `${para(`Hello ${order.customerName},`)}${para('Thank you for your order. Here is your bill.')}<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${items}</table>${table(rows)}<p style="font-size:12px;color:#64748b;margin-top:14px">Invoice no. ${esc(invoiceNo)} · Payment: ${esc(order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online')} · Deliver to: ${esc(order.address)}</p>`);
};

/** The admin's thank-you / closing message. Plain text from the admin is escaped and line breaks are kept. */
export const messageMail = ({ business: b, title, message, extraHtml = '', astrologerPhoto = false }) => shell(b, title, `${para(message)}${MSG_IMAGE}${extraHtml}`, astrologerPhoto ? ASTRO_CID : PHOTO_CID);

/** Earning statement for an astrologer / vendor: what the customer paid, the platform commission, and what they earn. */
export const earningStatement = ({ rows, total }) => table(`${rows.map(([l, v]) => row(l, esc(v))).join('')}${row('You earn', esc(total), true)}`);
