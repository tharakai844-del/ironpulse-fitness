import express from 'express';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const equipment = await prisma.equipment.findMany({
      include: { maintenanceLogs: { orderBy: { reportedAt: 'desc' }, take: 3 } },
      orderBy: { name: 'asc' },
    });
    res.json({ equipment });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      category: z.string().min(2),
      serialNumber: z.string().optional(),
      condition: z.enum(['EXCELLENT', 'GOOD', 'FAIR', 'DAMAGED', 'OUT_OF_SERVICE']).default('GOOD'),
      location: z.string().optional(),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.equipment.create({ data });
    res.status(201).json({ equipment: item });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/maintenance', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      issue: z.string().min(3),
      actionTaken: z.string().optional(),
      cost: z.number().optional(),
      status: z.enum(['PENDING', 'IN_PROGRESS', 'RESOLVED']).default('PENDING'),
    });
    const data = schema.parse(req.body);
    const log = await prisma.equipmentMaintenance.create({
      data: { ...data, equipmentId: req.params.id },
    });
    res.status(201).json({ log });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2).optional(),
      category: z.string().min(2).optional(),
      condition: z.enum(['EXCELLENT', 'GOOD', 'FAIR', 'DAMAGED', 'OUT_OF_SERVICE']).optional(),
      location: z.string().optional(),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const equipment = await prisma.equipment.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ equipment });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    await prisma.equipment.delete({ where: { id: req.params.id } });
    res.json({ message: 'Equipment removed' });
  } catch (err) {
    next(err);
  }
});

export default router;
