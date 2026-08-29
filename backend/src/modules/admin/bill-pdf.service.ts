import PDFDocument from 'pdfkit';

export type BillPdfItem = { label: string; amount: number };

export type BillPdfInput = {
  billId: string;
  billNumber: string;
  createdAt: Date;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  amount: number;
  currency: string;
  description?: string;
  notes?: string;
  items: BillPdfItem[];
  store: {
    name: string;
    tagline?: string;
    address?: string;
    phone?: string;
    email?: string;
  };
};

function formatMoney(amount: number, currency = 'INR') {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₹${amount}`;
  }
}

function formatDate(date: Date) {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Builds a branded invoice-style PDF buffer for a bill. */
export async function generateBillPdf(input: BillPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      info: {
        Title: `Invoice ${input.billNumber}`,
        Author: input.store.name,
        Subject: `Bill for ${input.customerName}`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width;
    const left = 50;
    const right = pageWidth - 50;
    const brand = '#1a1a1a';
    const muted = '#666666';
    const line = '#dddddd';

    // Header
    doc
      .fillColor(brand)
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(input.store.name, left, 50, { width: 280 });

    if (input.store.tagline) {
      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(10)
        .text(input.store.tagline, left, doc.y + 2, { width: 280 });
    }

    doc
      .fillColor(brand)
      .font('Helvetica-Bold')
      .fontSize(18)
      .text('INVOICE', left, 50, { width: right - left, align: 'right' });

    doc
      .fillColor(muted)
      .font('Helvetica')
      .fontSize(10)
      .text(`No. ${input.billNumber}`, left, 74, {
        width: right - left,
        align: 'right',
      })
      .text(`Date: ${formatDate(input.createdAt)}`, left, 88, {
        width: right - left,
        align: 'right',
      });

    let y = 130;
    doc
      .moveTo(left, y)
      .lineTo(right, y)
      .strokeColor(line)
      .lineWidth(1)
      .stroke();

    y += 20;

    // Store block
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(9).text('FROM', left, y);
    y += 14;
    doc.fillColor(brand).font('Helvetica-Bold').fontSize(11).text(input.store.name, left, y);
    y += 16;
    doc.fillColor(muted).font('Helvetica').fontSize(10);
    if (input.store.address) {
      doc.text(input.store.address, left, y, { width: 240 });
      y = doc.y + 4;
    }
    if (input.store.phone) {
      doc.text(`Phone: ${input.store.phone}`, left, y);
      y = doc.y + 2;
    }
    if (input.store.email) {
      doc.text(`Email: ${input.store.email}`, left, y);
      y = doc.y + 2;
    }

    // Customer block (right)
    let cy = 150;
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(9).text('BILL TO', 320, cy);
    cy += 14;
    doc
      .fillColor(brand)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(input.customerName, 320, cy, { width: 220 });
    cy = Math.max(cy + 16, doc.y);
    doc.fillColor(muted).font('Helvetica').fontSize(10);
    doc.text(`Phone: ${input.customerPhone}`, 320, cy, { width: 220 });
    cy = doc.y + 2;
    if (input.customerEmail) {
      doc.text(`Email: ${input.customerEmail}`, 320, cy, { width: 220 });
      cy = doc.y + 2;
    }

    y = Math.max(y, cy) + 24;

    doc
      .moveTo(left, y)
      .lineTo(right, y)
      .strokeColor(line)
      .stroke();

    y += 18;

    // Items table header
    doc.rect(left, y, right - left, 24).fill('#f5f5f5');
    doc
      .fillColor(brand)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Description', left + 10, y + 7, { width: 340 })
      .text('Amount', left + 360, y + 7, { width: 130, align: 'right' });

    y += 28;

    const rows: BillPdfItem[] =
      input.items.length > 0
        ? input.items
        : [
            {
              label: input.description?.trim() || 'Store purchase',
              amount: input.amount,
            },
          ];

    doc.font('Helvetica').fontSize(10).fillColor(brand);
    for (const row of rows) {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      doc.text(row.label || 'Item', left + 10, y, { width: 340 });
      const rowBottom = doc.y;
      doc.text(formatMoney(row.amount, input.currency), left + 360, y, {
        width: 130,
        align: 'right',
      });
      y = Math.max(rowBottom, doc.y) + 10;
      doc
        .moveTo(left, y)
        .lineTo(right, y)
        .strokeColor(line)
        .stroke();
      y += 10;
    }

    if (input.description?.trim() && input.items.length > 0) {
      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(9)
        .text(`Notes: ${input.description.trim()}`, left + 10, y, {
          width: right - left - 20,
        });
      y = doc.y + 16;
    }

    // Total
    y += 8;
    doc.rect(left + 280, y, right - left - 280, 36).fill('#1a1a1a');
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('TOTAL', left + 294, y + 11)
      .text(formatMoney(input.amount, input.currency), left + 360, y + 11, {
        width: 130,
        align: 'right',
      });

    y += 56;

    if (input.notes?.trim()) {
      doc
        .fillColor(muted)
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('ADDITIONAL NOTES', left, y);
      y += 14;
      doc
        .fillColor(brand)
        .font('Helvetica')
        .fontSize(10)
        .text(input.notes.trim(), left, y, { width: right - left });
      y = doc.y + 20;
    }

    doc
      .fillColor(muted)
      .font('Helvetica')
      .fontSize(9)
      .text('Thank you for shopping with us.', left, Math.max(y, 740), {
        width: right - left,
        align: 'center',
      });

    doc.end();
  });
}
