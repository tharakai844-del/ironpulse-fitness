import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get exercise library
router.get('/exercises', authenticate, async (req, res, next) => {
  try {
    const exercises = await prisma.exercise.findMany({ orderBy: { name: 'asc' } });
    res.json({ exercises });
  } catch (err) {
    next(err);
  }
});

// Trainer: get assigned members
router.get('/assigned-members', authenticate, authorize('TRAINER'), async (req, res, next) => {
  try {
    const members = await prisma.member.findMany({
      where: { assignedTrainerId: req.user.trainerProfile?.id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        progressRecords: { orderBy: { recordedAt: 'desc' }, take: 5 },
      },
    });
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

// Get workout plans (Trainer sees their created plans, Member sees their own)
router.get('/plans', authenticate, authorize('TRAINER', 'MEMBER'), async (req, res, next) => {
  try {
    const where = req.user.role === 'TRAINER'
      ? { trainerId: req.user.trainerProfile?.id }
      : { memberId: req.user.memberProfile?.id };

    const plans = await prisma.workoutPlan.findMany({
      where,
      include: {
        member: { include: { user: { select: { firstName: true, lastName: true } } } },
        trainer: { include: { user: { select: { firstName: true, lastName: true } } } },
        exercises: { include: { exercise: true } },
        completions: { orderBy: { completedAt: 'desc' }, take: 10 },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

// Trainer: create workout plan for assigned member
router.post('/plans', authenticate, authorize('TRAINER'), async (req, res, next) => {
  try {
    const schema = z.object({
      memberId: z.string(),
      title: z.string().min(2),
      goal: z.string().optional(),
      nutritionNotes: z.string().optional(),
      exercises: z.array(z.object({
        exerciseId: z.string(),
        dayOfWeek: z.string(),
        sets: z.number().int().positive(),
        reps: z.string(),
        restSeconds: z.number().int().default(60),
      })).default([]),
    });
    const data = schema.parse(req.body);
    const trainerId = req.user.trainerProfile?.id;
    if (!trainerId) return res.status(403).json({ message: 'Trainer profile required' });

    const plan = await prisma.workoutPlan.create({
      data: {
        memberId: data.memberId,
        trainerId,
        title: data.title,
        goal: data.goal,
        nutritionNotes: data.nutritionNotes,
        exercises: { create: data.exercises },
      },
      include: { exercises: { include: { exercise: true } } },
    });
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

// Member: log workout completion
router.post('/plans/:id/complete', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const completion = await prisma.workoutCompletion.create({
      data: { workoutPlanId: req.params.id, notes: req.body.notes || null },
    });
    res.status(201).json({ completion });
  } catch (err) {
    next(err);
  }
});

// Member or Trainer: record progress/measurements
router.post('/progress', authenticate, authorize('TRAINER', 'MEMBER'), async (req, res, next) => {
  try {
    const schema = z.object({
      memberId: z.string().optional(),
      weightKg: z.number().positive(),
      bodyFatPct: z.number().optional(),
      chestCm: z.number().optional(),
      waistCm: z.number().optional(),
      armCm: z.number().optional(),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const memberId = req.user.role === 'MEMBER' ? req.user.memberProfile?.id : data.memberId;
    if (!memberId) return res.status(400).json({ message: 'Member ID required' });

    const record = await prisma.memberProgress.create({
      data: {
        memberId,
        trainerId: req.user.role === 'TRAINER' ? req.user.trainerProfile?.id : null,
        weightKg: data.weightKg,
        bodyFatPct: data.bodyFatPct,
        chestCm: data.chestCm,
        waistCm: data.waistCm,
        armCm: data.armCm,
        notes: data.notes,
      },
    });
    res.status(201).json({ record });
  } catch (err) {
    next(err);
  }
});

router.get('/progress', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const records = await prisma.memberProgress.findMany({
      where: { memberId: req.user.memberProfile?.id },
      orderBy: { recordedAt: 'asc' },
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

export default router;
