import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { generateQrToken, generateQrDataUrl } from '../utils/qr.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

// Member self-service: get own digital card + QR + active subscription
router.get('/me/card', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const member = await prisma.member.findUnique({
      where: { userId: req.user.id },
      include: {
        user: { select: { firstName: true, lastName: true, email: true, phone: true, isActive: true } },
        assignedTrainer: { include: { user: { select: { firstName: true, lastName: true, phone: true } } } },
        subscriptions: {
          orderBy: { endDate: 'desc' },
          take: 5,
          include: { plan: true },
        },
      },
    });
    if (!member) return res.status(404).json({ message: 'Member profile not found' });
    const qrDataUrl = await generateQrDataUrl(member.qrToken);
    res.json({ member, qrDataUrl });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: list/search members
router.get('/', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const where = {};
    if (search) {
      where.OR = [
        { membershipCode: { contains: search, mode: 'insensitive' } },
        { user: { firstName: { contains: search, mode: 'insensitive' } } },
        { user: { lastName: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }
    if (status === 'ACTIVE' || status === 'EXPIRED' || status === 'FROZEN') {
      where.subscriptions = { some: { status } };
    }

    const members = await prisma.member.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, isActive: true, createdAt: true } },
        assignedTrainer: { include: { user: { select: { firstName: true, lastName: true } } } },
        subscriptions: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: true } },
      },
      orderBy: { joinedAt: 'desc' },
    });
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: register a new member
router.post('/', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8).default('IronPulse@2026'),
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      phone: z.string().optional(),
      gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
      fitnessGoal: z.string().optional(),
      assignedTrainerId: z.string().optional(),
      planId: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existing) return res.status(409).json({ message: 'Email already exists' });

    const passwordHash = await bcrypt.hash(data.password, 12);
    const membershipCode = `IPF-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const qrToken = generateQrToken(membershipCode);

    const member = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || null,
          role: 'MEMBER',
          isActive: true,
        },
      });

      const createdMember = await tx.member.create({
        data: {
          userId: user.id,
          membershipCode,
          qrToken,
          gender: data.gender || null,
          fitnessGoal: data.fitnessGoal || 'General Fitness',
          assignedTrainerId: data.assignedTrainerId || null,
        },
        include: { user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, isActive: true } } },
      });

      if (data.planId) {
        const plan = await tx.membershipPlan.findUnique({ where: { id: data.planId } });
        if (plan) {
          const startDate = new Date();
          const endDate = new Date(startDate.getTime() + plan.durationDays * 86400000);
          await tx.membershipSubscription.create({
            data: { memberId: createdMember.id, planId: plan.id, startDate, endDate, status: 'ACTIVE' },
          });
        }
      }
      return createdMember;
    });

    await logAudit({ userId: req.user.id, action: 'CREATE_MEMBER', entity: 'Member', entityId: member.id, ipAddress: req.ip });
    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: get single member details + QR
router.get('/:id', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const member = await prisma.member.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, isActive: true, createdAt: true } },
        assignedTrainer: { include: { user: { select: { firstName: true, lastName: true } } } },
        subscriptions: { orderBy: { endDate: 'desc' }, include: { plan: true } },
        payments: { orderBy: { paidAt: 'desc' }, take: 10 },
        attendances: { orderBy: { checkInAt: 'desc' }, take: 10 },
      },
    });
    if (!member) return res.status(404).json({ message: 'Member not found' });
    const qrDataUrl = await generateQrDataUrl(member.qrToken);
    res.json({ member, qrDataUrl });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: update member
router.put('/:id', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const schema = z.object({
      firstName: z.string().min(1).optional(),
      lastName: z.string().min(1).optional(),
      phone: z.string().optional(),
      fitnessGoal: z.string().optional(),
      assignedTrainerId: z.string().nullable().optional(),
      isActive: z.boolean().optional(),
    });
    const data = schema.parse(req.body);
    const existing = await prisma.member.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ message: 'Member not found' });

    const updated = await prisma.$transaction(async (tx) => {
      if (data.firstName || data.lastName || data.phone !== undefined || data.isActive !== undefined) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(data.firstName && { firstName: data.firstName }),
            ...(data.lastName && { lastName: data.lastName }),
            ...(data.phone !== undefined && { phone: data.phone }),
            ...(data.isActive !== undefined && { isActive: data.isActive }),
          },
        });
      }
      return tx.member.update({
        where: { id: req.params.id },
        data: {
          ...(data.fitnessGoal !== undefined && { fitnessGoal: data.fitnessGoal }),
          ...(data.assignedTrainerId !== undefined && { assignedTrainerId: data.assignedTrainerId }),
        },
        include: { user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, isActive: true } } },
      });
    });

    await logAudit({ userId: req.user.id, action: 'UPDATE_MEMBER', entity: 'Member', entityId: req.params.id, ipAddress: req.ip });
    res.json({ member: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
