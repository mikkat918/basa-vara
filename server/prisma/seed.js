import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

if (process.env.NODE_ENV !== 'development') {
  console.error('Seed stopped: set NODE_ENV=development before creating sample accounts.');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('Seed stopped: DATABASE_URL is missing. Set it in .env before seeding.');
  process.exit(1);
}

const db = new PrismaClient();
const accounts = [
  { email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD, name: 'Basa Vara Admin', role: 'ADMIN' },
  { email: process.env.SEED_TENANT_EMAIL, password: process.env.SEED_TENANT_PASSWORD, name: 'Sample Tenant', role: 'TENANT' },
  { email: process.env.SEED_LANDLORD_EMAIL, password: process.env.SEED_LANDLORD_PASSWORD, name: 'Sample Landlord', role: 'LANDLORD' },
];

try {
  for (const account of accounts) {
    if (!account.email || !account.password || account.password.length < 12) {
      throw new Error('Set each SEED_*_EMAIL and SEED_*_PASSWORD in .env (passwords must be at least 12 characters).');
    }
    const passwordHash = await bcrypt.hash(account.password, 12);
    await db.user.upsert({
      where: { email: account.email.toLowerCase() },
      create: {
        email: account.email.toLowerCase(),
        passwordHash,
        name: account.name,
        role: account.role,
        status: 'ACTIVE',
        wallet: { create: {} },
        ...(account.role === 'LANDLORD' ? { landlordProfile: { create: {} } } : {}),
        ...(account.role === 'TENANT' ? { tenantProfile: { create: { preferredAreas: [] } } } : {}),
      },
      update: { passwordHash, name: account.name, role: account.role, status: 'ACTIVE' },
    });
    console.log(`Seeded ${account.role.toLowerCase()} account: ${account.email}`);
  }
} catch (error) {
  if (error.message?.includes('Environment variable not found: DATABASE_URL')) {
    console.error('Seed stopped: DATABASE_URL is missing. Set it in .env before seeding.');
  } else if (error.code === 'P1001' || error.message?.includes('Can\'t reach database server')) {
    console.error('Seed stopped: PostgreSQL is unreachable. Start PostgreSQL and verify DATABASE_URL.');
  } else {
    console.error(`Seed stopped: ${error.message || 'database operation failed'}`);
  }
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
