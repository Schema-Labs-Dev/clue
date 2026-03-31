/**
 * Seed an admin user. Run with:
 *   npx ts-node -r tsconfig-paths/register src/admin/seed-admin.ts
 *
 * Or just use the backend startup log to find the auto-created admin.
 */
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import * as dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@clue.finance';
  const password = process.env.ADMIN_PASSWORD || 'clue-admin-2026';
  const hash = crypto.createHash('sha256').update(password).digest('hex');

  const admin = await prisma.user.upsert({
    where: { privyDid: 'admin-seed' },
    update: { adminPassword: hash, role: 'ADMIN', primaryEmail: email },
    create: {
      privyDid: 'admin-seed',
      displayName: 'Admin',
      primaryEmail: email,
      role: 'ADMIN',
      adminPassword: hash,
      status: 'ACTIVE',
    },
  });

  console.log(`Admin user ready: ${admin.primaryEmail} (id: ${admin.id})`);
  console.log(`Login with: email="${email}" password="${password}"`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
