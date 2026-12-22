import express from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

// Member: view own payment history
router.get('/my-payments', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { memberId: req.user.memberProfile?.id },
      include: { subscription: { include: { plan: true } } },
      orderBy: { paidAt: 'desc' },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: list payments
router.get('/payments', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      include: {
        member: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
        subscription: { include: { plan: true } },
      },
      orderBy: { paidAt: 'desc' },
      take: 100,
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: record payment
router.post('/payments', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const schema = z.object({
      memberId: z.string(),
      subscriptionId: z.string().optional(),
      amount: z.number().positive(),
      method: z.enum(['CASH', 'CARD', 'BANK_TRANSFER']),
      description: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const receiptNumber = `RCP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const payment = await prisma.payment.create({
      data: {
        ...data,
        receiptNumber,
        status: 'COMPLETED',
        recordedBy: `${req.user.firstName} ${req.user.lastName}`,
      },
      include: {
        member: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
      },
    });

    await logAudit({ userId: req.user.id, action: 'RECORD_PAYMENT', entity: 'Payment', entityId: payment.id, ipAddress: req.ip });
    res.status(201).json({ payment });
  } catch (err) {
    next(err);
  }
});

// Printable PDF Receipt (Admin, Receptionist, or owning Member)
router.get('/payments/:id/receipt', authenticate, async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: {
        member: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
        subscription: { include: { plan: true } },
      },
    });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    if (req.user.role === 'MEMBER' && payment.memberId !== req.user.memberProfile?.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (!['ADMIN', 'RECEPTIONIST', 'MEMBER'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=receipt-${payment.receiptNumber}.pdf`);
    doc.pipe(res);

    doc.fontSize(22).fillColor('#dc2626').text('IRONPULSE FITNESS', { align: 'center' });
    doc.fontSize(10).fillColor('#444444').text('Official Payment Receipt', { align: 'center' });
    doc.moveDown(1.5);

    doc.fontSize(12).fillColor('#111111');
    doc.text(`Receipt Number: ${payment.receiptNumber}`);
    doc.text(`Date: ${new Date(payment.paidAt).toLocaleString()}`);
    doc.text(`Member: ${payment.member.user.firstName} ${payment.member.user.lastName} (${payment.member.membershipCode})`);
    doc.text(`Payment Method: ${payment.method}`);
    doc.text(`Status: ${payment.status}`);
    if (payment.subscription?.plan) {
      doc.text(`Plan: ${payment.subscription.plan.name}`);
    }
    doc.moveDown();
    doc.fontSize(16).text(`Amount Paid: $${Number(payment.amount).toFixed(2)}`, { bold: true });
    doc.moveDown(2);
    doc.fontSize(9).fillColor('#666666').text('Thank you for training with IronPulse Fitness.', { align: 'center' });
    doc.end();
  } catch (err) {
    next(err);
  }
});

// ADMIN ONLY: Expenses
router.get('/expenses', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const expenses = await prisma.expense.findMany({ orderBy: { incurredAt: 'desc' } });
    res.json({ expenses });
  } catch (err) {
    next(err);
  }
});

router.post('/expenses', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().min(2),
      category: z.enum(['RENT', 'UTILITIES', 'EQUIPMENT', 'SALARIES', 'MAINTENANCE', 'MARKETING', 'OTHER']),
      amount: z.number().positive(),
      description: z.string().optional(),
      incurredAt: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const expense = await prisma.expense.create({
      data: {
        ...data,
        incurredAt: data.incurredAt ? new Date(data.incurredAt) : new Date(),
        recordedBy: `${req.user.firstName} ${req.user.lastName}`,
      },
    });
    await logAudit({ userId: req.user.id, action: 'RECORD_EXPENSE', entity: 'Expense', entityId: expense.id, ipAddress: req.ip });
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
});

router.delete('/expenses/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    await prisma.expense.delete({ where: { id: req.params.id } });
    await logAudit({ userId: req.user.id, action: 'DELETE_EXPENSE', entity: 'Expense', entityId: req.params.id, ipAddress: req.ip });
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
});

// ADMIN ONLY: CSV Export of Financial Report
router.get('/reports/csv', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const [payments, expenses] = await Promise.all([
      prisma.payment.findMany({ orderBy: { paidAt: 'desc' } }),
      prisma.expense.findMany({ orderBy: { incurredAt: 'desc' } }),
    ]);

    const rows = ['Type,Date,Reference/Title,Category/Method,Amount'];
    payments.forEach((p) => {
      rows.push(`INCOME,${new Date(p.paidAt).toISOString().split('T')[0]},${p.receiptNumber},${p.method},${p.amount}`);
    });
    expenses.forEach((e) => {
      rows.push(`EXPENSE,${new Date(e.incurredAt).toISOString().split('T')[0]},"${e.title}",${e.category},-${e.amount}`);
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=ironpulse-financial-report.csv');
    res.send(rows.join('\n'));
  } catch (err) {
    next(err);
  }
});

// ADMIN ONLY: PDF Export of Financial Report
router.get('/reports/pdf', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const [payments, expenses] = await Promise.all([
      prisma.payment.findMany({ where: { status: 'COMPLETED' } }),
      prisma.expense.findMany(),
    ]);
    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=ironpulse-financial-report.pdf');
    doc.pipe(res);

    doc.fontSize(20).fillColor('#dc2626').text('IRONPULSE FITNESS - FINANCIAL REPORT', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).fillColor('#111111');
    doc.text(`Generated: ${new Date().toLocaleString()}`);
    doc.text(`Total Revenue: $${totalRevenue.toFixed(2)}`);
    doc.text(`Total Expenses: $${totalExpenses.toFixed(2)}`);
    doc.text(`Net Income: $${(totalRevenue - totalExpenses).toFixed(2)}`);
    doc.end();
  } catch (err) {
    next(err);
  }
});

export default router;
