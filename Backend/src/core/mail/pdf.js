import PDFDocument from 'pdfkit';

// The built-in PDF font has no ₹ glyph, so amounts are printed as "Rs."
const rs = (n) => `Rs. ${(Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const build = (draw) => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  doc.on('end', () => resolve(Buffer.concat(chunks)));
  doc.on('error', reject);
  draw(doc);
  doc.end();
});

const header = (doc, b, title, invoiceNo) => {
  doc.rect(0, 0, doc.page.width, 90).fill('#1e1b4b');
  doc.fillColor('#fff').fontSize(20).font('Helvetica-Bold').text(b.name, 48, 28);
  doc.fontSize(10).font('Helvetica').fillColor('#c7d2fe').text(title, 48, 54);
  doc.fillColor('#fff').fontSize(10).text(`Invoice: ${invoiceNo}`, 0, 34, { align: 'right', width: doc.page.width - 48 });
  doc.text(new Date().toLocaleDateString('en-IN'), 0, 50, { align: 'right', width: doc.page.width - 48 });
  doc.fillColor('#0f172a').font('Helvetica');
  doc.y = 115;
};

const line = (doc, label, value, bold) => {
  const y = doc.y;
  doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 12 : 10.5).fillColor(bold ? '#1e1b4b' : '#334155');
  doc.text(label, 48, y, { width: 330 });
  doc.text(value, 380, y, { width: doc.page.width - 428, align: 'right' });
  doc.moveDown(0.5);
};
const rule = (doc) => { doc.moveTo(48, doc.y).lineTo(doc.page.width - 48, doc.y).strokeColor('#e2e8f0').stroke(); doc.moveDown(0.6); };

const footer = (doc, b) => {
  doc.fontSize(8.5).fillColor('#64748b').text([b.name, b.address, b.gstin && `GSTIN ${b.gstin}`, b.phone].filter(Boolean).join(' | '), 48, doc.page.height - 70, { width: doc.page.width - 96, align: 'center' });
};

export const consultationPdf = ({ business: b, booking, customerName, astrologerName, invoiceNo }) => build((doc) => {
  header(doc, b, 'Tax invoice - Consultation', invoiceNo);
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text(`Billed to: ${customerName}`).moveDown(1);
  line(doc, 'Consultation', `${astrologerName} (${booking.mode})`);
  line(doc, 'Booking', booking.bookingId);
  line(doc, 'Duration', `${booking.durationMinutes} min`);
  if (booking.serviceName) {
    line(doc, 'Service', booking.serviceName);
    rule(doc);
    line(doc, 'Astrologer charge', rs(booking.servicePrice));
    if (booking.platformFee > 0) line(doc, 'Platform fee', rs(booking.platformFee));
    if (booking.extendedMinutes > 0) line(doc, `Extra ${booking.extendedMinutes} min`, rs(booking.baseAmount - booking.servicePrice - booking.platformFee));
  } else line(doc, 'Rate', `${rs(booking.ratePerMin)} / min`);
  const off = Number(booking.discountNet) || 0;
  if (off > 0) {
    rule(doc);
    line(doc, 'Session value', rs((Number(booking.baseAmount) || 0) + off));
    line(doc, booking.freeChat ? 'First consultation offer (free)' : 'Discount', `- ${rs(off)}`);
  }
  rule(doc);
  // nothing charged: no tax lines, they would only show zeros
  if (booking.amount > 0) {
    line(doc, 'Taxable value', rs(booking.baseAmount));
    if (booking.gstPercent > 0) line(doc, `GST @ ${booking.gstPercent}%`, rs(booking.gst));
    rule(doc);
  }
  line(doc, 'Total paid', booking.freeChat && !(booking.amount > 0) ? 'FREE' : rs(booking.amount), true);
  if (booking.freeChat) doc.moveDown(1).font('Helvetica').fontSize(10).fillColor('#166534').text(`This was your first consultation on ${b.name}, so it was free. You paid nothing.`);
  footer(doc, b);
});

export const orderPdf = ({ business: b, order, invoiceNo }) => build((doc) => {
  header(doc, b, `Tax invoice - Order ${order.orderId}`, invoiceNo);
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#0f172a').text(`Billed to: ${order.customerName}`);
  doc.font('Helvetica').fontSize(10).fillColor('#475569').text(`Deliver to: ${order.address}`).moveDown(1);
  for (const i of order.items) line(doc, `${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''} x ${i.qty}`, rs(i.price * i.qty));
  rule(doc);
  line(doc, 'Items total', rs(order.subtotal));
  if (order.discount > 0) line(doc, 'Discount', `- ${rs(order.discount)}`);
  line(doc, 'Delivery charge', order.shipping > 0 ? rs(order.shipping) : 'Free');
  if (order.codCharge > 0) line(doc, 'COD charge', rs(order.codCharge));
  if (order.platformFee > 0) line(doc, 'Platform fee', rs(order.platformFee));
  if (order.gst > 0) line(doc, `GST${order.gstInclusive ? ' (included in prices)' : ''}`, rs(order.gst));
  rule(doc);
  line(doc, 'Total', rs(order.total), true);
  doc.moveDown().fontSize(9.5).font('Helvetica').fillColor('#64748b').text(`Payment: ${order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'}`);
  footer(doc, b);
});
