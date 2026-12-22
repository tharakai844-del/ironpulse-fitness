import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Admin: create fitness class
router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().min(2),
      category: z.string().min(2),
      description: z.string().optional(),
      trainerId: z.string(),
      scheduleDay: z.string(),
      startTime: z.string(),
      durationMin: z.number().int().positive().default(60),
      capacity: z.number().int().positive().default(20),
      location: z.string().default('Main Studio'),
    });
    const data = schema.parse(req.body);
    const fitnessClass = await prisma.fitnessClass.create({ data });
    res.status(201).json({ fitnessClass });
  } catch (err) {
    next(err);
  }
});

// Member: get my class bookings
router.get('/my-bookings', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const bookings = await prisma.classBooking.findMany({
      where: { memberId: req.user.memberProfile?.id },
      include: {
        fitnessClass: {
          include: { trainer: { include: { user: { select: { firstName: true, lastName: true } } } } },
        },
      },
      orderBy: { sessionDate: 'desc' },
    });
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

// Member: book a class (prevent duplicate & over-capacity)
router.post('/:id/book', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const memberId = req.user.memberProfile?.id;
    if (!memberId) return res.status(400).json({ message: 'Member profile required' });

    const { sessionDate } = z.object({ sessionDate: z.string() }).parse(req.body);
    const parsedDate = new Date(sessionDate);

    const booking = await prisma.$transaction(async (tx) => {
      const fitnessClass = await tx.fitnessClass.findUnique({ where: { id: req.params.id } });
      if (!fitnessClass || !fitnessClass.isActive) {
        throw Object.assign(new Error('Class not found or inactive'), { statusCode: 404 });
      }

      const existing = await tx.classBooking.findFirst({
        where: { classId: req.params.id, memberId, sessionDate: parsedDate, status: 'CONFIRMED' },
      });
      if (existing) {
        throw Object.assign(new Error('You have already booked this class session'), { statusCode: 409 });
      }

      const currentCount = await tx.classBooking.count({
        where: { classId: req.params.id, sessionDate: parsedDate, status: 'CONFIRMED' },
      });
      if (currentCount >= fitnessClass.capacity) {
        throw Object.assign(new Error('Class is at full capacity'), { statusCode: 400 });
      }

      return tx.classBooking.create({
        data: { classId: req.params.id, memberId, sessionDate: parsedDate, status: 'CONFIRMED' },
      });
    });

    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

// Member: cancel booking
router.patch('/bookings/:bookingId/cancel', authenticate, authorize('MEMBER'), async (req, res, next) => {
  try {
    const booking = await prisma.classBooking.findUnique({ where: { id: req.params.bookingId } });
    if (!booking || booking.memberId !== req.user.memberProfile?.id) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    const updated = await prisma.classBooking.update({
      where: { id: req.params.bookingId },
      data: { status: 'CANCELLED' },
    });
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

// Personal Training Appointments
router.get('/appointments', authenticate, authorize('TRAINER', 'MEMBER'), async (req, res, next) => {
  try {
    const where = req.user.role === 'TRAINER'
      ? { trainerId: req.user.trainerProfile?.id }
      : { memberId: req.user.memberProfile?.id };
    const appointments = await prisma.trainingAppointment.findMany({
      where,
      include: {
        member: { include: { user: { select: { firstName: true, lastName: true } } } },
        trainer: { include: { user: { select: { firstName: true, lastName: true } } } },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    res.json({ appointments });
  } catch (err) {
    next(err);
  }
});

router.post('/appointments', authenticate, authorize('TRAINER', 'MEMBER'), async (req, res, next) => {
  try {
    const schema = z.object({
      trainerId: z.string(),
      memberId: z.string().optional(),
      scheduledAt: z.string(),
      durationMin: z.number().int().positive().default(60),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const memberId = req.user.role === 'MEMBER' ? req.user.memberProfile?.id : data.memberId;
    if (!memberId) return res.status(400).json({ message: 'Member ID required' });

    const appointment = await prisma.trainingAppointment.create({
      data: {
        memberId,
        trainerId: data.trainerId,
        scheduledAt: new Date(data.scheduledAt),
        durationMin: data.durationMin,
        notes: data.notes,
      },
    });
    res.status(201).json({ appointment });
  } catch (err) {
    next(err);
  }
});

router.patch('/appointments/:id', authenticate, authorize('TRAINER', 'MEMBER'), async (req, res, next) => {
  try {
    const { status } = z.object({ status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED']) }).parse(req.body);
    const appointment = await prisma.trainingAppointment.update({
      where: { id: req.params.id },
      data: { status },
    });
    res.json({ appointment });
  } catch (err) {
    next(err);
  }
});

export default router;
