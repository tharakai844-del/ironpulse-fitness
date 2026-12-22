import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateQrToken } from '../src/utils/qr.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding IronPulse Fitness database...');

  const passwordHash = await bcrypt.hash('Demo@2026', 10);

  // 1. Admin
  await prisma.user.upsert({
    where: { email: 'admin@ironpulse.fit' },
    update: {},
    create: {
      email: 'admin@ironpulse.fit',
      passwordHash,
      firstName: 'Marcus',
      lastName: 'Vance',
      phone: '+1-555-0100',
      role: 'ADMIN',
      staffProfile: { create: { employeeCode: 'ADM-001', position: 'Gym Director', workSchedule: 'Mon-Fri 08:00-17:00' } },
    },
  });

  // 2. Receptionists (2)
  const receptionists = [
    { email: 'reception1@ironpulse.fit', firstName: 'Elena', lastName: 'Rostova', code: 'REC-001' },
    { email: 'reception2@ironpulse.fit', firstName: 'Devon', lastName: 'Brooks', code: 'REC-002' },
  ];
  for (const r of receptionists) {
    await prisma.user.upsert({
      where: { email: r.email },
      update: {},
      create: {
        email: r.email,
        passwordHash,
        firstName: r.firstName,
        lastName: r.lastName,
        phone: '+1-555-0110',
        role: 'RECEPTIONIST',
        staffProfile: { create: { employeeCode: r.code, position: 'Front Desk', workSchedule: 'Mon-Sat 06:00-14:00' } },
      },
    });
  }

  // 3. Trainers (5)
  const trainerData = [
    { email: 'trainer1@ironpulse.fit', firstName: 'Alex', lastName: 'Mercer', specialty: 'Strength & Hypertrophy', exp: 8 },
    { email: 'trainer2@ironpulse.fit', firstName: 'Maya', lastName: 'Lin', specialty: 'HIIT & Conditioning', exp: 6 },
    { email: 'trainer3@ironpulse.fit', firstName: 'Carlos', lastName: 'Mendez', specialty: 'Boxing & Combat', exp: 10 },
    { email: 'trainer4@ironpulse.fit', firstName: 'Sophia', lastName: 'Patel', specialty: 'Yoga & Mobility', exp: 7 },
    { email: 'trainer5@ironpulse.fit', firstName: 'Liam', lastName: 'OConnor', specialty: 'Functional Fitness', exp: 5 },
  ];
  const trainers = [];
  for (const t of trainerData) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        email: t.email,
        passwordHash,
        firstName: t.firstName,
        lastName: t.lastName,
        phone: '+1-555-0120',
        role: 'TRAINER',
        trainerProfile: {
          create: {
            specialty: t.specialty,
            experienceYrs: t.exp,
            bio: `Certified ${t.specialty} coach with ${t.exp} years of experience.`,
            availability: 'Mon-Sat 06:00-18:00',
          },
        },
      },
      include: { trainerProfile: true },
    });
    trainers.push(user.trainerProfile);
  }

  // 4. Membership Plans (4)
  const planData = [
    { name: 'Monthly Pulse', description: 'Full gym access & locker rooms', duration: 'MONTHLY', durationDays: 30, price: 49.99, features: ['24/7 Gym Access', 'Locker & Showers', '1 Free Assessment'], isPopular: false },
    { name: 'Quarterly Pro', description: 'Gym access + group fitness classes', duration: 'QUARTERLY', durationDays: 90, price: 134.99, discountPercent: 10, features: ['24/7 Gym Access', 'Unlimited Group Classes', 'Monthly Body Scan'], isPopular: true },
    { name: 'Half-Year Elite', description: 'Classes + 2 PT sessions/month', duration: 'HALF_YEARLY', durationDays: 180, price: 249.99, discountPercent: 15, features: ['All Pro Features', '2 PT Sessions/Month', 'Nutrition Guide'], isPopular: false },
    { name: 'Annual Iron', description: 'All-inclusive VIP membership', duration: 'ANNUAL', durationDays: 365, price: 449.99, discountPercent: 25, features: ['All Elite Features', 'Unlimited PT', 'Guest Passes', 'Priority Booking'], isPopular: false },
  ];
  const plans = [];
  for (const p of planData) {
    const plan = await prisma.membershipPlan.upsert({
      where: { name: p.name },
      update: {},
      create: p,
    });
    plans.push(plan);
  }

  // 5. Members (30)
  for (let i = 1; i <= 30; i++) {
    const email = `member${i}@ironpulse.fit`;
    const code = `IPF-2026-${String(i).padStart(3, '0')}`;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing) {
      const assignedTrainer = trainers[i % trainers.length];
      const plan = plans[i % plans.length];
      const isExpired = i % 7 === 0;
      const startDate = new Date(Date.now() - (isExpired ? 60 : 10) * 86400000);
      const endDate = new Date(startDate.getTime() + plan.durationDays * 86400000);

      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName: `Member`,
          lastName: `${i}`,
          phone: `+1-555-10${String(i).padStart(2, '0')}`,
          role: 'MEMBER',
          memberProfile: {
            create: {
              membershipCode: code,
              qrToken: generateQrToken(code),
              fitnessGoal: i % 2 === 0 ? 'Muscle Gain' : 'Fat Loss & Conditioning',
              assignedTrainerId: assignedTrainer.id,
              subscriptions: {
                create: {
                  planId: plan.id,
                  startDate,
                  endDate,
                  status: isExpired ? 'EXPIRED' : 'ACTIVE',
                },
              },
              payments: {
                create: {
                  amount: plan.price,
                  method: i % 3 === 0 ? 'CARD' : i % 2 === 0 ? 'CASH' : 'BANK_TRANSFER',
                  status: 'COMPLETED',
                  receiptNumber: `RCP-SEED-${String(i).padStart(4, '0')}`,
                  recordedBy: 'System Seed',
                },
              },
            },
          },
        },
      });
    }
  }

  // 6. Exercises & Fitness Classes
  const exercises = [
    { name: 'Barbell Squat', muscleGroup: 'Legs', equipment: 'Barbell & Rack' },
    { name: 'Bench Press', muscleGroup: 'Chest', equipment: 'Barbell & Bench' },
    { name: 'Deadlift', muscleGroup: 'Back', equipment: 'Barbell' },
    { name: 'Pull-Ups', muscleGroup: 'Back', equipment: 'Pull-Up Bar' },
    { name: 'Kettlebell Swing', muscleGroup: 'Full Body', equipment: 'Kettlebell' },
  ];
  for (const ex of exercises) {
    await prisma.exercise.upsert({ where: { name: ex.name }, update: {}, create: ex });
  }

  const classCount = await prisma.fitnessClass.count();
  if (classCount === 0 && trainers.length > 0) {
    await prisma.fitnessClass.createMany({
      data: [
        { title: 'Morning Power Yoga', category: 'Yoga', trainerId: trainers[3].id, scheduleDay: 'Monday', startTime: '07:00', capacity: 20, location: 'Zen Studio' },
        { title: 'Inferno HIIT', category: 'HIIT', trainerId: trainers[1].id, scheduleDay: 'Tuesday', startTime: '18:00', capacity: 16, location: 'Turf Zone' },
        { title: 'Heavy Iron Strength', category: 'Strength Training', trainerId: trainers[0].id, scheduleDay: 'Wednesday', startTime: '17:30', capacity: 12, location: 'Main Floor' },
        { title: 'Combat Boxing', category: 'Boxing', trainerId: trainers[2].id, scheduleDay: 'Thursday', startTime: '19:00', capacity: 18, location: 'Boxing Ring' },
        { title: 'Zumba Cardio Party', category: 'Zumba', trainerId: trainers[4].id, scheduleDay: 'Saturday', startTime: '10:00', capacity: 25, location: 'Main Studio' },
      ],
    });
  }

  // 7. Equipment & Expenses
  const eqCount = await prisma.equipment.count();
  if (eqCount === 0) {
    await prisma.equipment.createMany({
      data: [
        { name: 'Olympic Power Rack #1', category: 'Strength', serialNumber: 'IP-PR-001', condition: 'EXCELLENT', location: 'Main Floor' },
        { name: 'Commercial Treadmill #4', category: 'Cardio', serialNumber: 'IP-TM-004', condition: 'GOOD', location: 'Cardio Deck' },
        { name: 'Cable Crossover Machine', category: 'Strength', serialNumber: 'IP-CC-002', condition: 'DAMAGED', location: 'Main Floor', notes: 'Left pulley cable frayed' },
      ],
    });
  }

  const expCount = await prisma.expense.count();
  if (expCount === 0) {
    await prisma.expense.createMany({
      data: [
        { title: 'Facility Rent', category: 'RENT', amount: 4500.00, recordedBy: 'Marcus Vance' },
        { title: 'Electricity & Water', category: 'UTILITIES', amount: 850.00, recordedBy: 'Marcus Vance' },
        { title: 'Treadmill Belt Replacement', category: 'MAINTENANCE', amount: 320.00, recordedBy: 'Marcus Vance' },
      ],
    });
  }

  // 8. Website Content
  await prisma.websiteContent.upsert({
    where: { key: 'announcement' },
    update: {},
    create: { key: 'announcement', title: 'New Year Transformation Challenge', content: 'Join our 8-week transformation challenge starting next Monday! Free body composition scan for all members.' },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
