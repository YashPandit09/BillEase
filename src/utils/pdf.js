// Vector PDF generator that renders an invoice to A4 matching the legacy bill (bill no 582)
// structure exactly: boxed header, meta/receiver grid, item table, tax summary, signature.
import jsPDF from 'jspdf';

const fmt2 = (n) => Number(n || 0).toFixed(2);
const fmtComma = (n) =>
  Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Layout constants (mm, A4 portrait 210 x 297)
const M = 8;
const L = M;
const R = 202;
const W = R - L;
const MIDX = 105;
const PAGE_BOTTOM = 289;

// Item column right-edge offsets from L
const C = { sr: 14, desc: 92, hsn: 108, qty: 130, rate: 166, total: 194 };
const COL_SEPS = [C.sr, C.desc, C.hsn, C.qty, C.rate];
const HEAD_H = 6;
const ROW_H = 5.2;

// Summary geometry
const xS = L + 112; // words | totals divider
const xL2 = xS + 52; // totals label | rate%
const xR2 = xS + 64; // rate% | value
const SUM_RH = 5.6;
const SUM_H = SUM_RH * 6;
const SIG_H = 22;

function drawHeader(doc, seller) {
  const h = 33;
  doc.setLineWidth(0.4);
  doc.rect(L, M, W, h);
  doc.setFont('times', 'bold');
  doc.setFontSize(19);
  doc.text(seller.name || '', MIDX, M + 7, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(seller.regdAddress || '', MIDX, M + 12.5, { align: 'center' });
  doc.text(`${seller.place || ''} Mobile No. ${seller.mobile || ''}`, MIDX, M + 16.5, { align: 'center' });
  doc.text(`Udyog Aadhaar No.${seller.udyogAadhaar || ''}`, MIDX, M + 20.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`GSTIN NO. ${seller.gstin || ''}`, MIDX, M + 25, { align: 'center' });
  doc.setFontSize(10);
  doc.text('TAX INVOICE', MIDX, M + 30.5, { align: 'center' });
  return M + h;
}

function drawMeta(doc, data, y) {
  const { customer } = data;
  const x1 = L + 30;
  const x2 = L + 116;
  const r1h = 6.5, r2h = 6.5, r3h = 6, r4h = 22;
  const top = y;
  const yA = top + r1h;
  const yB = yA + r2h;
  const yC = yB + r3h;
  const bottom = yC + r4h;

  doc.setLineWidth(0.3);
  doc.rect(L, top, W, bottom - top);
  doc.line(x2, top, x2, bottom);
  doc.line(x1, top, x1, yB);
  doc.line(L, yA, x2, yA);
  doc.line(x2, yA, R, yA);
  doc.line(L, yB, R, yB);
  doc.line(L, yC, x2, yC);
  doc.line(x2, yC, R, yC);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Invoice No.', L + 2, yA - 2);
  doc.text(String(data.invoiceNo || ''), x1 + 2, yA - 2);
  doc.text('Invoice Date', L + 2, yB - 2);
  doc.text(String(data.invoiceDate || ''), x1 + 2, yB - 2);
  doc.text(`YOUR CH. NO. ${data.yourChNo || ''}`, x2 + 2, yA - 2);
  doc.text(`DATE:- ${data.yourChDate || ''}`, x2 + 2, yB - 2);

  doc.setFont('helvetica', 'bold');
  doc.text('Details of Receiver (Bill to)', L + 2, yC - 1.5);
  doc.setFont('helvetica', 'normal');
  let ry = yC + 4;
  doc.text(`Name : ${(customer && customer.name) || ''}`, L + 2, ry); ry += 4.5;
  doc.text(`Add : ${(customer && customer.address) || ''}`, L + 2, ry); ry += 4.5;
  doc.text(`State Code :${(customer && customer.stateCode) || ''}`, L + 2, ry); ry += 4.5;
  doc.text(`GSTIN NO.:- ${(customer && customer.gstin) || ''}`, L + 2, ry);

  doc.text(`Our Ch.No. ${data.ourChNo || ''}`, x2 + 2, yC - 1.5);
  doc.text(`Date:- ${data.ourChDate || ''}`, x2 + 2, yC + 4);

  return bottom;
}

function drawItemsHeader(doc, y) {
  doc.setLineWidth(0.3);
  doc.rect(L, y, W, HEAD_H);
  COL_SEPS.forEach((off) => doc.line(L + off, y, L + off, y + HEAD_H));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const ty = y + HEAD_H - 1.8;
  doc.text('Sr.No.', L + C.sr / 2, ty, { align: 'center' });
  doc.text('Description of Goods', L + C.sr + 2, ty);
  doc.text('HSN', L + (C.desc + C.hsn) / 2, ty, { align: 'center' });
  doc.text('Qty/Unit', L + (C.hsn + C.qty) / 2, ty, { align: 'center' });
  doc.text('Rate', L + C.rate - 2, ty, { align: 'right' });
  doc.text('Total', L + C.total - 2, ty, { align: 'right' });
  return y + HEAD_H;
}

function drawItemRow(doc, y, item, showHsn) {
  doc.setLineWidth(0.3);
  doc.rect(L, y, W, ROW_H);
  COL_SEPS.forEach((off) => doc.line(L + off, y, L + off, y + ROW_H));
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const ty = y + ROW_H - 1.6;
  doc.text(String(item.srNo), L + C.sr / 2, ty, { align: 'center' });
  doc.text(String(item.description || ''), L + C.sr + 2, ty);
  doc.text(showHsn ? String(item.hsn || '') : '', L + (C.desc + C.hsn) / 2, ty, { align: 'center' });
  doc.text(String(item.qty), L + (C.hsn + C.qty) / 2, ty, { align: 'center' });
  doc.text(fmt2(item.rate), L + C.rate - 2, ty, { align: 'right' });
  doc.text(fmt2(item.total), L + C.total - 2, ty, { align: 'right' });
  return y + ROW_H;
}

function drawSummary(doc, data, y) {
  const t = data.totals;
  const top = y;
  const bottom = top + SUM_H;
  doc.setLineWidth(0.3);
  doc.rect(L, top, W, SUM_H);
  doc.line(xS, top, xS, bottom);
  for (let i = 1; i < 6; i += 1) doc.line(xS, top + i * SUM_RH, R, top + i * SUM_RH);
  doc.line(xR2, top, xR2, bottom);
  doc.line(xL2, top + SUM_RH, xL2, top + 4 * SUM_RH);

  const rowY = (i) => top + i * SUM_RH + SUM_RH - 1.7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Total Invoice Amount before Tax', xS + 2, rowY(0));
  doc.text(fmtComma(t.subTotal), R - 2, rowY(0), { align: 'right' });

  doc.text('Add: CGST', xS + 2, rowY(1));
  doc.text(`${t.cgstRate}%`, xR2 - 2, rowY(1), { align: 'right' });
  if (t.cgstAmt) doc.text(fmt2(t.cgstAmt), R - 2, rowY(1), { align: 'right' });

  doc.text('Add: SGST', xS + 2, rowY(2));
  doc.text(`${t.sgstRate}%`, xR2 - 2, rowY(2), { align: 'right' });
  if (t.sgstAmt) doc.text(fmt2(t.sgstAmt), R - 2, rowY(2), { align: 'right' });

  doc.text('Add:IGST', xS + 2, rowY(3));
  doc.text(`${t.igstRate}%`, xR2 - 2, rowY(3), { align: 'right' });
  if (t.igstAmt) doc.text(fmt2(t.igstAmt), R - 2, rowY(3), { align: 'right' });

  doc.text('Total Tax Amount', xS + 2, rowY(4));
  doc.text(fmt2(t.totalTax), R - 2, rowY(4), { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text('Total Invoice Amount After Tax', xS + 2, rowY(5));
  doc.text(fmtComma(t.amountAfterTax), R - 2, rowY(5), { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text('Total Invoice Amount in Words', L + 2, top + SUM_RH + 1);
  doc.setFont('helvetica', 'normal');
  const words = doc.splitTextToSize(t.amountInWords || '', xS - L - 6);
  doc.text(words, L + 2, top + SUM_RH * 2.4);

  return bottom;
}

function drawSignature(doc, seller, y) {
  doc.setLineWidth(0.3);
  doc.rect(L, y, W, SIG_H);
  doc.line(xS, y, xS, y + SIG_H);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`FOR ${seller.name || ''}`, (xS + R) / 2, y + 6, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Signature', (xS + R) / 2, y + SIG_H - 3, { align: 'center' });
}

export function generateInvoicePdf(data) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const items = data.items || [];

  let y = drawHeader(doc, data.seller);
  y = drawMeta(doc, data, y);
  y = drawItemsHeader(doc, y);

  items.forEach((item, idx) => {
    if (y + ROW_H > PAGE_BOTTOM) {
      doc.addPage();
      y = drawItemsHeader(doc, M);
    }
    y = drawItemRow(doc, y, item, idx === 0);
  });

  if (y + SUM_H + SIG_H > PAGE_BOTTOM) {
    doc.addPage();
    y = M;
  }
  y = drawSummary(doc, data, y);
  drawSignature(doc, data.seller, y);

  return doc;
}

const fileName = (data) => `${String(data.invoiceNo || 'invoice').replace(/[/\\:*?"<>|]/g, '-')}.pdf`;

export function downloadInvoicePdf(data) {
  generateInvoicePdf(data).save(fileName(data));
}

export function printInvoicePdf(data) {
  const doc = generateInvoicePdf(data);
  doc.autoPrint();
  const url = doc.output('bloburl');
  const win = window.open(url, '_blank');
  if (win) win.focus();
}
