import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { verifyQrToken } from '../utils/qr.js';

const router = express.Router();

// Member: view own attendance history
router.get('/my-attendance', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const records = await prisma.attendance.findMany({
      where: { memberId: req.user.memberProfile?.id },
      orderBy: { checkInAt: 'desc' },
      take: 30,
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: daily attendance list
router.get('/', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const records = await prisma.attendance.findMany({
      where: { checkInAt: { gte: today } },
      include: {
        member: {
          include: { user: { select: { firstName: true, lastName: true, email: true } } },
        },
      },
      orderBy: { checkInAt: 'desc' },
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: Check-in (QR or Manual)
router.post('/check-in', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const schema = z.object({
      qrToken: z.string().optional(),
      membershipCode: z.string().optional(),
      method: z.enum(['QR', 'MANUAL']).default('QR'),
    });
    const data = schema.parse(req.body);

    let code = data.membershipCode;
    if (data.qrToken) {
      code = verifyQrToken(data.qrToken);
      if (!code) {
        return res.status(400).json({ message: 'Invalid or tampered QR code' });
      }
    }
    if (!code) {
      return res.status(400).json({ message: 'Provide a valid QR token or membership code' });
    }

    const member = await prisma.member.findUnique({
      where: { membershipCode: code },
      include: {
        user: { select: { firstName: true, lastName: true, isActive: true } },
        subscriptions: { where: { status: 'ACTIVE', endDate: { gt: new Date() } }, take: 1 },
      },
    });

    if (!member || !member.user.isActive) {
      return res.status(404).json({ message: 'Member not found or account inactive' });
    }

    if (member.subscriptions.length === 0) {
      return res.status(403).json({ message: 'Membership is expired or inactive. Please renew before check-in.' });
    }

    // Prevent duplicate active check-in
    const activeSession = await prisma.attendance.findFirst({
      where: { memberId: member.id, checkOutAt: null },
    });
    if (activeSession) {
      return res.status(409).json({ message: 'Member is already checked in' });
    }

    const attendance = await prisma.attendance.create({
      data: {
        memberId: member.id,
        method: data.method,
        recordedBy: `${req.user.firstName} ${req.user.lastName}`,
      },
      include: {
        member: { include: { user: { select: { firstName: true, lastName: true } } } },
      },
    });

    res.status(201).json({ attendance, message: `Checked in ${member.user.firstName} ${member.user.lastName}` });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: Check-out
router.post('/check-out/:id', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const attendance = await prisma.attendance.update({
      where: { id: req.params.id },
      data: { checkOutAt: new Date() },
    });
    res.json({ attendance });
  } catch (err) {
    next(err);
  }
});

export default router;
