import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Admin Dashboard Analytics
router.get('/dashboard/admin', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      totalMembers,
      activeSubscriptions,
      expiredSubscriptions,
      newRegistrations,
      dailyAttendance,
      monthlyPayments,
      monthlyExpenses,
      totalTrainers,
    ] = await Promise.all([
      prisma.member.count(),
      prisma.membershipSubscription.count({ where: { status: 'ACTIVE' } }),
      prisma.membershipSubscription.count({ where: { status: 'EXPIRED' } }),
      prisma.member.count({ where: { joinedAt: { gte: startOfMonth } } }),
      prisma.attendance.count({ where: { checkInAt: { gte: startOfDay } } }),
      prisma.payment.aggregate({
        where: { paidAt: { gte: startOfMonth }, status: 'COMPLETED' },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { incurredAt: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      prisma.trainer.count(),
    ]);

    const monthlyRevenue = Number(monthlyPayments._sum.amount || 0);
    const totalExpense = Number(monthlyExpenses._sum.amount || 0);

    res.json({
      stats: {
        totalMembers,
        activeSubscriptions,
        expiredSubscriptions,
        newRegistrations,
        dailyAttendance,
        monthlyRevenue,
        monthlyExpenses: totalExpense,
        netIncome: monthlyRevenue - totalExpense,
        totalTrainers,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Notifications
router.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

// Internal Messages
router.get('/messages', authenticate, async (req, res, next) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        OR: [{ senderId: req.user.id }, { receiverId: req.user.id }],
      },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, role: true } },
        receiver: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

router.post('/messages', authenticate, async (req, res, next) => {
  try {
    const schema = z.object({ receiverId: z.string(), content: z.string().min(1) });
    const data = schema.parse(req.body);
    const message = await prisma.message.create({
      data: { senderId: req.user.id, receiverId: data.receiverId, content: data.content },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, role: true } },
        receiver: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
    });
    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: Inquiries
router.get('/inquiries', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const inquiries = await prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ inquiries });
  } catch (err) {
    next(err);
  }
});

router.patch('/inquiries/:id', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const { status } = z.object({ status: z.enum(['NEW', 'CONTACTED', 'SCHEDULED_TOUR', 'CONVERTED', 'CLOSED']) }).parse(req.body);
    const inquiry = await prisma.inquiry.update({ where: { id: req.params.id }, data: { status } });
    res.json({ inquiry });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', authenticate, async (req, res, next) => {
  try {
    const notification = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { isRead: true },
    });
    res.json({ notification });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { user: { select: { email: true, firstName: true, lastName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// Admin: Website Content Management
router.put('/content/:key', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { title, content, isActive } = req.body;
    const updated = await prisma.websiteContent.upsert({
      where: { key: req.params.key },
      update: { title, content, isActive },
      create: { key: req.params.key, title, content, isActive: isActive ?? true },
    });
    res.json({ content: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
