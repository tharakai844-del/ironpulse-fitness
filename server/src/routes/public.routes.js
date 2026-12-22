import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';

const router = express.Router();

router.get('/plans', async (req, res, next) => {
  try {
    const plans = await prisma.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

router.get('/trainers', async (req, res, next) => {
  try {
    const trainers = await prisma.trainer.findMany({
      where: { user: { isActive: true } },
      include: {
        user: { select: { firstName: true, lastName: true, avatarUrl: true } },
      },
    });
    res.json({ trainers });
  } catch (err) {
    next(err);
  }
});

router.get('/classes', async (req, res, next) => {
  try {
    const classes = await prisma.fitnessClass.findMany({
      where: { isActive: true },
      include: {
        trainer: { include: { user: { select: { firstName: true, lastName: true } } } },
        _count: { select: { bookings: { where: { status: 'CONFIRMED' } } } },
      },
      orderBy: { scheduleDay: 'asc' },
    });
    res.json({ classes });
  } catch (err) {
    next(err);
  }
});

router.get('/content', async (req, res, next) => {
  try {
    const [contents, media] = await Promise.all([
      prisma.websiteContent.findMany({ where: { isActive: true } }),
      prisma.mediaAsset.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);
    res.json({ contents, media });
  } catch (err) {
    next(err);
  }
});

router.post('/inquiries', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      phone: z.string().optional(),
      type: z.enum(['MEMBERSHIP', 'GYM_TOUR', 'GENERAL']).default('MEMBERSHIP'),
      message: z.string().min(5),
    });
    const data = schema.parse(req.body);
    const inquiry = await prisma.inquiry.create({ data });
    res.status(201).json({ inquiry, message: 'Thank you! Our team will contact you shortly.' });
  } catch (err) {
    next(err);
  }
});

export default router;
