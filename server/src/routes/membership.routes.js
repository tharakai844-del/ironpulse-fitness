import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

// Admin: create membership plan
router.post('/plans', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      description: z.string().min(5),
      duration: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL']),
      durationDays: z.number().int().positive(),
      price: z.number().positive(),
      discountPercent: z.number().min(0).max(100).default(0),
      features: z.array(z.string()).default([]),
      isPopular: z.boolean().default(false),
    });
    const data = schema.parse(req.body);
    const plan = await prisma.membershipPlan.create({ data });
    await logAudit({ userId: req.user.id, action: 'CREATE_PLAN', entity: 'MembershipPlan', entityId: plan.id, ipAddress: req.ip });
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

// Admin: update membership plan
router.put('/plans/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const plan = await prisma.membershipPlan.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json({ plan });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: renew or create subscription for a member
router.post('/subscriptions/renew', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const schema = z.object({
      memberId: z.string(),
      planId: z.string(),
      notes: z.string().optional(),
    });
    const { memberId, planId, notes } = schema.parse(req.body);
    const plan = await prisma.membershipPlan.findUnique({ where: { id: planId } });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + plan.durationDays * 86400000);

    const subscription = await prisma.membershipSubscription.create({
      data: { memberId, planId, startDate, endDate, status: 'ACTIVE', notes },
      include: { plan: true },
    });

    await logAudit({ userId: req.user.id, action: 'RENEW_SUBSCRIPTION', entity: 'MembershipSubscription', entityId: subscription.id, ipAddress: req.ip });
    res.status(201).json({ subscription });
  } catch (err) {
    next(err);
  }
});

// Admin & Receptionist: freeze or unfreeze subscription
router.patch('/subscriptions/:id/status', authenticate, authorize('ADMIN', 'RECEPTIONIST'), async (req, res, next) => {
  try {
    const { status } = z.object({ status: z.enum(['ACTIVE', 'FROZEN', 'EXPIRED', 'CANCELLED']) }).parse(req.body);
    const subscription = await prisma.membershipSubscription.update({
      where: { id: req.params.id },
      data: {
        status,
        frozenAt: status === 'FROZEN' ? new Date() : null,
      },
    });
    res.json({ subscription });
  } catch (err) {
    next(err);
  }
});

export default router;
