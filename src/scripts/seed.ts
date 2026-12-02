import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { User } from '../modules/auth/user.model';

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

async function runSeed(): Promise<void> {
  try {
    await connectDB();
    await seedAdmin();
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
