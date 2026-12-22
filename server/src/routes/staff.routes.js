import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

// Admin: list all staff and trainers
router.get('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const staff = await prisma.user.findMany({
      where: { role: { in: ['TRAINER', 'RECEPTIONIST', 'ADMIN'] } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        trainerProfile: true,
        staffProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ staff });
  } catch (err) {
    next(err);
  }
});

// Admin: create staff or trainer
router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8).default('Staff@2026'),
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      phone: z.string().optional(),
      role: z.enum(['TRAINER', 'RECEPTIONIST']),
      specialty: z.string().optional(),
      experienceYrs: z.number().int().optional(),
      workSchedule: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existing) return res.status(409).json({ message: 'Email already exists' });

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || null,
          role: data.role,
          isActive: true,
        },
      });

      if (data.role === 'TRAINER') {
        await tx.trainer.create({
          data: {
            userId: created.id,
            specialty: data.specialty || 'Strength & Conditioning',
            experienceYrs: data.experienceYrs || 2,
            availability: data.workSchedule || 'Mon-Sat 06:00-14:00',
          },
        });
      } else {
        await tx.staff.create({
          data: {
            userId: created.id,
            employeeCode: `EMP-${Date.now().toString().slice(-5)}`,
            position: 'Front Desk Receptionist',
            workSchedule: data.workSchedule || 'Mon-Sat 08:00-17:00',
          },
        });
      }
      return created;
    });

    await logAudit({ userId: req.user.id, action: 'CREATE_STAFF', entity: 'User', entityId: user.id, ipAddress: req.ip });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

// Admin: toggle staff active status
router.patch('/:id/status', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
    });
    await logAudit({ userId: req.user.id, action: 'TOGGLE_STAFF_STATUS', entity: 'User', entityId: user.id, ipAddress: req.ip });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
