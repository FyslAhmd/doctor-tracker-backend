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

const DOCTOR_NAMES: readonly { firstName: string; lastName: string }[] = [
  { firstName: 'Mahbubur', lastName: 'Rahman' },
  { firstName: 'Farzana', lastName: 'Chowdhury' },
  { firstName: 'Kamrul', lastName: 'Islam' },
  { firstName: 'Nusrat', lastName: 'Jahan' },
  { firstName: 'Tariqul', lastName: 'Alam' },
  { firstName: 'Shirin', lastName: 'Akter' },
  { firstName: 'Rezaul', lastName: 'Karim' },
  { firstName: 'Taslima', lastName: 'Begum' },
  { firstName: 'Rafiqul', lastName: 'Haque' },
  { firstName: 'Sabina', lastName: 'Yasmin' },
  { firstName: 'Nazmul', lastName: 'Huda' },
  { firstName: 'Samira', lastName: 'Siddiqui' },
  { firstName: 'Shafiqul', lastName: 'Islam' },
  { firstName: 'Lubna', lastName: 'Rahman' },
  { firstName: 'Anwar', lastName: 'Hossain' },
  { firstName: 'Meherun', lastName: 'Nesa' },
  { firstName: 'Ashraful', lastName: 'Kabir' },
  { firstName: 'Rubina', lastName: 'Parveen' },
  { firstName: 'Mosharraf', lastName: 'Hossain' },
  { firstName: 'Tahmina', lastName: 'Sultana' },
  { firstName: 'Zahidul', lastName: 'Hasan' },
  { firstName: 'Roksana', lastName: 'Khatun' },
  { firstName: 'Mizanur', lastName: 'Rahman' },
  { firstName: 'Humayra', lastName: 'Kabir' },
  { firstName: 'Shamsul', lastName: 'Arefin' },
  { firstName: 'Nasrin', lastName: 'Jahan' },
  { firstName: 'Habibur', lastName: 'Rahman' },
  { firstName: 'Israt', lastName: 'Jahan' },
  { firstName: 'Golam', lastName: 'Kibria' },
  { firstName: 'Afrin', lastName: 'Chowdhury' },
];

const MALE_FIRST_NAMES = [
  'Tanvir',
  'Ariful',
  'Rakibul',
  'Mehedi',
  'Sajid',
  'Imran',
  'Nayeem',
  'Farhan',
  'Sohel',
  'Asif',
  'Shahriar',
  'Mahmudul',
  'Jubayer',
  'Rashedul',
  'Touhidul',
  'Saiful',
  'Shuvo',
  'Maruf',
  'Khaled',
  'Masud',
  'Faisal',
  'Ashikur',
  'Badrul',
  'Delwar',
  'Enamul',
  'Fazlul',
  'Iftekhar',
  'Jahidul',
  'Kawsar',
  'Monirul',
] as const;

const FEMALE_FIRST_NAMES = [
  'Sadia',
  'Tasnim',
  'Maliha',
  'Lamia',
  'Nafisa',
  'Jannatul',
  'Sumaiya',
  'Fariha',
  'Tanjina',
  'Nishat',
  'Sharmin',
  'Mousumi',
  'Rumana',
  'Sultana',
  'Mim',
  'Tania',
  'Nadia',
  'Fabiha',
  'Anika',
  'Zarin',
  'Dilruba',
  'Hasina',
  'Khaleda',
  'Mahmuda',
  'Nargis',
  'Parvin',
  'Rehana',
  'Salma',
  'Shahnaz',
  'Yasmin',
] as const;

const LAST_NAMES = [
  'Rahman',
  'Chowdhury',
  'Islam',
  'Hossain',
  'Ahmed',
  'Karim',
  'Alam',
  'Hasan',
  'Uddin',
  'Siddiqui',
  'Khan',
  'Haque',
  'Sarkar',
  'Talukder',
  'Bhuiyan',
  'Majumder',
  'Biswas',
  'Kabir',
  'Zaman',
  'Miah',
  'Akter',
  'Sultana',
  'Begum',
  'Khatun',
] as const;

const CLINICAL_NOTES = [
  'Scheduled for routine 30-day follow-up and blood panel review.',
  'Responding well to current medication; maintain daily dosage.',
  'Advised lifestyle adjustments and dietary monitoring.',
  'Initial consultation completed; awaiting lab diagnostics.',
  'Symptoms stabilized after recent treatment plan adjustment.',
  'Referred for imaging and specialist evaluation.',
] as const;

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
  const operator = faker.helpers.arrayElement(['17', '18', '19', '16', '15', '13']);
  const firstPart = faker.string.numeric(2);
  const lastPart = faker.string.numeric(6);
  return `+880 ${operator}${firstPart}-${lastPart}`;
}

function pickPatientName(gender: PatientGender): { firstName: string; lastName: string } {
  const firstName =
    gender === 'male'
      ? faker.helpers.arrayElement(MALE_FIRST_NAMES)
      : gender === 'female'
        ? faker.helpers.arrayElement(FEMALE_FIRST_NAMES)
        : faker.helpers.arrayElement([...MALE_FIRST_NAMES, ...FEMALE_FIRST_NAMES]);

  const lastName = faker.helpers.arrayElement(LAST_NAMES);
  return { firstName, lastName };
}

export async function seedAdmin(): Promise<void> {
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email }).select('_id email role').lean();

  if (existing) {
    console.info(`[seed] Admin user already exists (${existing.email}), skipping.`);
    return;
  }

  await User.create({
    name: 'System Admin',
    email,
    password: env.SEED_ADMIN_PASSWORD,
    role: 'admin',
  });

  console.info(`[seed] Admin user created (${email})`);
}

async function seedDoctorsAndPatients(reset: boolean): Promise<void> {
  if (reset) {
    console.info('[seed] --reset flag detected: clearing existing doctors and patients...');
    await Promise.all([Patient.deleteMany({}), Doctor.deleteMany({})]);
  }

  const [existingDoctors, existingPatients] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
  ]);

  if (!reset && (existingDoctors > 0 || existingPatients > 0)) {
    console.info(
      `[seed] Existing clinical data found (${existingDoctors} doctors, ${existingPatients} patients). Pass --reset to re-seed.`
    );
    return;
  }

  faker.seed(202604);

  const doctorDocs = DOCTOR_NAMES.map(({ firstName, lastName }, idx) => {
    const specialization = SPECIALIZATIONS[idx % SPECIALIZATIONS.length] ?? 'Cardiology';
    const hospital = HOSPITALS[idx % HOSPITALS.length] ?? 'Square Hospital';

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

  // Weight top doctors higher so caseload distribution looks realistic
  const weightedPool: number[] = [];
  doctorDocs.forEach((_, idx) => {
    const weight = idx < 5 ? 5 : idx < 12 ? 3 : idx < 22 ? 2 : 1;
    for (let i = 0; i < weight; i += 1) {
      weightedPool.push(idx);
    }
  });

  const patientCountMap = new Map<string, number>();

  const patientDocs = Array.from({ length: PATIENT_COUNT }, (_, idx) => {
    const doctorIndex = faker.helpers.arrayElement(weightedPool);
    const assignedDoctor = doctorDocs[doctorIndex];
    if (!assignedDoctor) {
      throw new Error('Failed to select doctor during seed');
    }

    const doctorIdStr = assignedDoctor._id.toString();
    patientCountMap.set(doctorIdStr, (patientCountMap.get(doctorIdStr) ?? 0) + 1);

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

    const gender: PatientGender = faker.helpers.arrayElement(PATIENT_GENDERS);
    const { firstName, lastName } = pickPatientName(gender);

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

  for (const doc of doctorDocs) {
    doc.patientCount = patientCountMap.get(doc._id.toString()) ?? 0;
  }

  await Doctor.insertMany(doctorDocs, { ordered: false });
  await Patient.insertMany(patientDocs, { ordered: false });

  console.info(`[seed] Seeded ${doctorDocs.length} doctors and ${patientDocs.length} patients.`);
}

async function runSeed(): Promise<void> {
  const reset = process.argv.includes('--reset');

  try {
    await connectDB();
    await Promise.all([User.syncIndexes(), Doctor.syncIndexes(), Patient.syncIndexes()]);
    await seedAdmin();
    await seedDoctorsAndPatients(reset);
  } catch (error) {
    console.error('[seed] Failed:', error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  void runSeed();
}
