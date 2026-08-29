import bcrypt from 'bcryptjs';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { bills, users } from '@/db/schema/index.js';
import { ApiError } from '@/shared/errors/api-error.js';
import { AuthService } from '@/modules/auth/auth.service.js';
import { ROLES, isSuperAdminRole } from '@/shared/roles.js';
import {
  deleteUploadedImageByUrl,
  uploadBuffer,
} from '@/modules/storage/storage.service.js';
import { AdminService } from './admin.service.js';
import { generateBillPdf } from './bill-pdf.service.js';
import { Logger } from '@/config/logger.js';

function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

function formatInr(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function parseBillItems(itemsJson: string) {
  try {
    return JSON.parse(itemsJson) as Array<{ label: string; amount: number }>;
  } catch {
    return [];
  }
}

function billNumberFromId(id: string) {
  return `GS-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

export class StaffService {
  static async listUsers() {
    const rows = await db.query.users.findMany({
      orderBy: [desc(users.createdAt)],
    });
    return rows.map((user) => AuthService.sanitizeUser(user));
  }

  static async createStaffUser(input: {
    name: string;
    email: string;
    password: string;
    phone?: string | null;
    role: 'admin' | 'user';
  }) {
    const email = input.email.trim().toLowerCase();
    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existing) {
      throw ApiError.conflict('An account with this email already exists');
    }

    if (input.phone) {
      const phone = digitsOnly(input.phone);
      const phoneTaken = await db.query.users.findFirst({
        where: eq(users.phone, phone),
      });
      if (phoneTaken) {
        throw ApiError.conflict('An account with this phone already exists');
      }
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const [created] = await db
      .insert(users)
      .values({
        name: input.name.trim(),
        email,
        phone: input.phone ? digitsOnly(input.phone) : null,
        passwordHash,
        role: input.role,
        emailVerified: true,
      })
      .returning();

    return AuthService.sanitizeUser(created);
  }

  static async updateUser(
    id: string,
    input: {
      name?: string;
      email?: string | null;
      phone?: string | null;
      avatarUrl?: string | null;
      role?: 'admin' | 'user';
      emailVerified?: boolean;
      phoneVerified?: boolean;
      password?: string;
    },
  ) {
    const existing = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!existing) throw ApiError.notFound('User not found');

    if (isSuperAdminRole(existing.role) && input.role) {
      throw ApiError.forbidden('Super admin role cannot be changed');
    }

    if (input.email) {
      const email = input.email.trim().toLowerCase();
      const clash = await db.query.users.findFirst({ where: eq(users.email, email) });
      if (clash && clash.id !== id) {
        throw ApiError.conflict('Email already in use');
      }
    }

    if (input.phone) {
      const phone = digitsOnly(input.phone);
      const clash = await db.query.users.findFirst({ where: eq(users.phone, phone) });
      if (clash && clash.id !== id) {
        throw ApiError.conflict('Phone already in use');
      }
    }

    const passwordHash = input.password
      ? await bcrypt.hash(input.password, 12)
      : undefined;

    const [updated] = await db
      .update(users)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.email !== undefined
          ? { email: input.email ? input.email.trim().toLowerCase() : null }
          : {}),
        ...(input.phone !== undefined
          ? { phone: input.phone ? digitsOnly(input.phone) : null }
          : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.emailVerified !== undefined
          ? { emailVerified: input.emailVerified }
          : {}),
        ...(input.phoneVerified !== undefined
          ? { phoneVerified: input.phoneVerified }
          : {}),
        ...(passwordHash ? { passwordHash } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    return AuthService.sanitizeUser(updated);
  }

  static async listBills() {
    return db.query.bills.findMany({ orderBy: [desc(bills.createdAt)] });
  }

  private static async generateAndUploadBillPdf(bill: typeof bills.$inferSelect) {
    const settings = await AdminService.getSiteSettings();
    const items = parseBillItems(bill.itemsJson);
    const number = billNumberFromId(bill.id);

    const pdfBuffer = await generateBillPdf({
      billId: bill.id,
      billNumber: number,
      createdAt: bill.createdAt,
      customerName: bill.customerName,
      customerPhone: bill.customerPhone,
      customerEmail: bill.customerEmail,
      amount: bill.amount,
      currency: bill.currency,
      description: bill.description,
      notes: bill.notes,
      items,
      store: {
        name: 'The Gentleman Store',
        tagline: settings.tagline,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
      },
    });

    if (bill.pdfUrl) {
      await deleteUploadedImageByUrl(bill.pdfUrl).catch(() => false);
    }

    const uploaded = await uploadBuffer({
      buffer: pdfBuffer,
      folder: 'bills',
      fileName: `${number}.pdf`,
      contentType: 'application/pdf',
    });

    const [updated] = await db
      .update(bills)
      .set({
        pdfUrl: uploaded.publicUrl,
        updatedAt: new Date(),
      })
      .where(eq(bills.id, bill.id))
      .returning();

    return updated;
  }

  static async createBill(
    createdBy: string,
    input: {
      customerName: string;
      customerPhone: string;
      customerEmail?: string | null;
      amount: number;
      description?: string;
      items?: Array<{ label: string; amount: number }>;
      notes?: string;
    },
  ) {
    const phone = digitsOnly(input.customerPhone);
    if (phone.length < 10) {
      throw ApiError.badRequest('Enter a valid customer phone number with country code');
    }

    const items = input.items ?? [];
    const [created] = await db
      .insert(bills)
      .values({
        customerName: input.customerName.trim(),
        customerPhone: phone,
        customerEmail: input.customerEmail?.trim() || null,
        amount: input.amount,
        description: input.description?.trim() || '',
        itemsJson: JSON.stringify(items),
        notes: input.notes?.trim() || '',
        status: 'draft',
        createdBy,
      })
      .returning();

    try {
      return await StaffService.generateAndUploadBillPdf(created);
    } catch (error) {
      Logger.error('Bill PDF generation/upload failed; bill saved without PDF', error, {
        billId: created.id,
      });
      return created;
    }
  }

  static async sendBill(id: string) {
    let bill = await db.query.bills.findFirst({ where: eq(bills.id, id) });
    if (!bill) throw ApiError.notFound('Bill not found');

    if (!bill.pdfUrl) {
      bill = await StaffService.generateAndUploadBillPdf(bill);
    }

    if (!bill.pdfUrl) {
      throw ApiError.internal(
        'Could not generate bill PDF. Check STORAGE_* settings in backend .env.',
      );
    }

    const settings = await AdminService.getSiteSettings();
    const storeName = 'The Gentleman Store';
    const items = parseBillItems(bill.itemsJson);
    const number = billNumberFromId(bill.id);

    const itemLines = items
      .map((item) => `• ${item.label}: ${formatInr(item.amount)}`)
      .join('\n');

    const message = [
      `Invoice ${number} from ${storeName}`,
      `Customer: ${bill.customerName}`,
      `Amount: ${formatInr(bill.amount)}`,
      bill.description ? `Details: ${bill.description}` : '',
      itemLines ? `Items:\n${itemLines}` : '',
      bill.notes ? `Notes: ${bill.notes}` : '',
      `PDF invoice: ${bill.pdfUrl}`,
      settings.phone ? `Store phone: ${settings.phone}` : '',
      'Please confirm once paid. Thank you!',
    ]
      .filter(Boolean)
      .join('\n');

    const whatsappUrl = `https://wa.me/${bill.customerPhone}?text=${encodeURIComponent(message)}`;

    const [updated] = await db
      .update(bills)
      .set({
        status: 'sent',
        whatsappUrl,
        sentAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(bills.id, id))
      .returning();

    return {
      bill: updated,
      whatsappUrl,
      pdfUrl: updated.pdfUrl,
      message,
      smsHint:
        'Open the WhatsApp link to send this bill (with PDF link) to the customer. SMS provider can be configured later via Twilio.',
    };
  }

  static async deleteBill(id: string) {
    const bill = await db.query.bills.findFirst({ where: eq(bills.id, id) });
    if (bill?.pdfUrl) {
      await deleteUploadedImageByUrl(bill.pdfUrl).catch(() => false);
    }
    await db.delete(bills).where(eq(bills.id, id));
  }

  static async countSuperAdmins() {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, ROLES.SUPER_ADMIN));
    return result[0]?.count ?? 0;
  }

  static async ensureSingleSuperAdminInvariant() {
    const supers = await db.query.users.findMany({
      where: eq(users.role, ROLES.SUPER_ADMIN),
      orderBy: [users.createdAt],
    });
    if (supers.length <= 1) return;
    for (const extra of supers.slice(1)) {
      await db
        .update(users)
        .set({ role: ROLES.ADMIN, updatedAt: new Date() })
        .where(eq(users.id, extra.id));
    }
  }
}
