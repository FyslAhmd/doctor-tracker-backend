import { faker } from '@faker-js/faker';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { User } from '../modules/auth/user.model';
import { Doctor } from '../modules/doctor/doctor.model';
import {
  Patient,
  PATIENT_CONDITIONS,
  PATIENT_GENDERS,
  type PatientCondition,
  type PatientGender,
} from '../modules/patient/patient.model';

const SPECIALIZATIONS = [
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Dermatology',
  'Oncology',
  'Pulmonology',
  'Internal Medicine',
] as const;

const HOSPITALS = [
  'Square Hospital',
  'Evercare Hospital',
  'United Hospital',
  'Labaid Specialized Hospital',
  'Ibn Sina Medical Center',
  'Green Life Hospital',
] as const;

const CLINICAL_NOTES = [
  'Scheduled for routine 30-day follow-up and blood panel review.',
  'Responding well to current medication; maintain daily dosage.',
  'Advised lifestyle adjustments and dietary monitoring.',
  'Initial consultation completed; awaiting lab diagnostics.',
  'Symptoms stabilized after recent treatment plan adjustment.',
  'Referred for imaging and specialist evaluation.',
] as const;

const DOCTOR_COUNT = 30;
const PATIENT_COUNT = 300;
const DAY_MS = 24 * 60 * 60 * 1000;

function randomDateBetweenDaysAgo(minDaysAgo: number, maxDaysAgo: number): Date {
  const now = Date.now();
  const minOffset = minDaysAgo * DAY_MS;
  const maxOffset = maxDaysAgo * DAY_MS;
  const offset = faker.number.int({ min: minOffset, max: maxOffset });
  return new Date(now - offset);
}

function generatePhoneNumber(): string {
  const prefix = faker.helpers.arrayElement(['017', '018', '019', '016', '015']);
  const middle = faker.string.numeric(4);
  const last = faker.string.numeric(4);
  return `+880 ${prefix}${middle}-${last}`;
}

export async function seedAdmin(): Promise<void> {
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email }).select('_id email role').lean();

  if (existing) {
    console.info(`ℹ️ Admin user already exists (${existing.email}) — skipping creation.`);
    return;
  }

  await User.create({
    name: 'System Admin',
    email,
    password: env.SEED_ADMIN_PASSWORD,
    role: 'admin',
  });

  console.info(`✅ Admin user created (${email})`);
}

async function seedDoctorsAndPatients(reset: boolean): Promise<void> {
  if (reset) {
    console.info('🧹 --reset flag detected: clearing existing doctors and patients...');
    await Promise.all([Patient.deleteMany({}), Doctor.deleteMany({})]);
  }

  const [existingDoctors, existingPatients] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
  ]);

  if (!reset && (existingDoctors > 0 || existingPatients > 0)) {
    console.info(
      `ℹ️ Existing clinical data found (${existingDoctors} doctors, ${existingPatients} patients) — skipping bulk seed. Pass --reset to re-seed.`
    );
    return;
  }

  // Deterministic faker seed for clean, repeatable demo datasets
  faker.seed(202604);

  // 1. Build 30 doctors spread across the last 12 months (with natural activity in recent 60 days)
  const doctorDocs = Array.from({ length: DOCTOR_COUNT }, (_, idx) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const specialization = SPECIALIZATIONS[idx % SPECIALIZATIONS.length] ?? 'Cardiology';
    const hospital = HOSPITALS[idx % HOSPITALS.length] ?? 'Square Hospital';

    // Spread doctors: 6 in last 30 days, 5 in 31–60 days, 19 across 61–350 days
    let createdAt: Date;
    if (idx < 6) {
      createdAt = randomDateBetweenDaysAgo(1, 28);
    } else if (idx < 11) {
      createdAt = randomDateBetweenDaysAgo(32, 58);
    } else {
      createdAt = randomDateBetweenDaysAgo(62, 345);
    }

    const emailSlug = `${firstName}.${lastName}.${idx + 1}`
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '');

    return {
      _id: new mongoose.Types.ObjectId(),
      name: `Dr. ${firstName} ${lastName}`,
      specialization,
      hospital,
      phone: generatePhoneNumber(),
      email: `${emailSlug}@doctortracker.org`,
      patientCount: 0,
      createdAt,
      updatedAt: createdAt,
    };
  });

  // Weight doctor selection so top doctors visibly stand out in analytics charts
  const doctorWeights = doctorDocs.map((_, idx) => {
    if (idx < 5) return 5;
    if (idx < 12) return 3;
    if (idx < 22) return 2;
    return 1;
  });
  const weightedPool: number[] = [];
  doctorWeights.forEach((weight, idx) => {
    for (let i = 0; i < weight; i += 1) {
      weightedPool.push(idx);
    }
  });

  const patientCountMap = new Map<string, number>();

  // 2. Build 300 patients across all conditions & genders over the last 12 months
  const patientDocs = Array.from({ length: PATIENT_COUNT }, (_, idx) => {
    const doctorIndex = faker.helpers.arrayElement(weightedPool);
    const assignedDoctor = doctorDocs[doctorIndex];
    if (!assignedDoctor) {
      throw new Error('Failed to select doctor during seed');
    }

    const doctorIdStr = assignedDoctor._id.toString();
    patientCountMap.set(doctorIdStr, (patientCountMap.get(doctorIdStr) ?? 0) + 1);

    // Ensure rich trend activity across 7d, 30d, 31-60d, and full 12m windows
    let createdAt: Date;
    if (idx < 28) {
      createdAt = randomDateBetweenDaysAgo(0, 6);
    } else if (idx < 85) {
      createdAt = randomDateBetweenDaysAgo(7, 29);
    } else if (idx < 130) {
      createdAt = randomDateBetweenDaysAgo(30, 59);
    } else {
      createdAt = randomDateBetweenDaysAgo(60, 355);
    }

    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const gender: PatientGender = faker.helpers.arrayElement(PATIENT_GENDERS);

    // Weighted condition distribution (all 8 represented)
    const condition: PatientCondition =
      idx < PATIENT_CONDITIONS.length
        ? (PATIENT_CONDITIONS[idx] ?? 'other')
        : faker.helpers.arrayElement([
            'hypertension',
            'hypertension',
            'diabetes',
            'diabetes',
            'cardiac',
            'cardiac',
            'asthma',
            'asthma',
            'infection',
            'fracture',
            'cancer',
            'other',
          ]);

    const includeEmail = faker.datatype.boolean({ probability: 0.72 });
    const includeNotes = faker.datatype.boolean({ probability: 0.65 });

    const emailSlug = `${firstName}.${lastName}.${idx + 1}`
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '');

    return {
      name: `${firstName} ${lastName}`,
      age: faker.number.int({ min: 4, max: 86 }),
      gender,
      phone: generatePhoneNumber(),
      ...(includeEmail ? { email: `${emailSlug}@patientmail.org` } : {}),
      condition,
      ...(includeNotes ? { notes: faker.helpers.arrayElement(CLINICAL_NOTES) } : {}),
      doctor: assignedDoctor._id,
      createdAt,
      updatedAt: createdAt,
    };
  });

  // Apply exact denormalized patientCount on every doctor before insertMany
  for (const doc of doctorDocs) {
    doc.patientCount = patientCountMap.get(doc._id.toString()) ?? 0;
  }

  await Doctor.insertMany(doctorDocs, { ordered: false });
  await Patient.insertMany(patientDocs, { ordered: false });

  console.info(
    `✅ Seeded ${doctorDocs.length} doctors and ${patientDocs.length} patients with exact patientCount values.`
  );
}

async function runSeed(): Promise<void> {
  const reset = process.argv.includes('--reset');

  try {
    await connectDB();
    await Promise.all([User.syncIndexes(), Doctor.syncIndexes(), Patient.syncIndexes()]);
    await seedAdmin();
    await seedDoctorsAndPatients(reset);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  void runSeed();
}
