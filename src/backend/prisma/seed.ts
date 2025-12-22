import { PrismaClient } from '../src/generated/prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();
const SALT_ROUNDS = 12;

async function main() {
  console.log('🌱 Seeding database...\n');

  // Create test user
  console.log('👤 Creating test user...');
  const testUserExists = await prisma.user.findUnique({
    where: { email: 'test@dcu.ie' }
  });

  if (!testUserExists) {
    const testUserHash = await bcrypt.hash('Test123!', SALT_ROUNDS);
    const testUser = await prisma.user.create({
      data: {
        email: 'test@dcu.ie',
        passwordHash: testUserHash,
        fullName: 'Test User',
        verified: true,
        role: 'STUDENT',
        bio: 'Test account for messaging',
        reputationScore: 5.0,
      }
    });
    console.log(`✅ Created test user: ${testUser.email} (ID: ${testUser.id})`);
    console.log('   🔑 Password: Test123!');
  } else {
    console.log(`⚠️  Test user already exists: ${testUserExists.email}`);
  }

  // Seed allowed domains
  const domains = [
    { domain: 'dcu.ie', description: 'Dublin City University' },
    { domain: 'mail.dcu.ie', description: 'Dublin City University (Mail)' },
    // Add more universities as needed
    // { domain: 'tcd.ie', description: 'Trinity College Dublin' },
    // { domain: 'ucd.ie', description: 'University College Dublin' },
  ];

  console.log('\n📧 Adding allowed email domains...');
  
  for (const domain of domains) {
    const existing = await prisma.allowedDomain.findUnique({
      where: { domain: domain.domain },
    });

    if (!existing) {
      await prisma.allowedDomain.create({
        data: domain,
      });
      console.log(`  ✅ Added: ${domain.domain} (${domain.description})`);
    } else {
      console.log(`  ⏭️  Skipped: ${domain.domain} (already exists)`);
    }
  }

  // Seed categories
  const categories = [
    { name: 'Textbooks', description: 'Academic textbooks and study materials' },
    { name: 'Electronics', description: 'Laptops, phones, chargers, etc.' },
    { name: 'Furniture', description: 'Desks, chairs, shelves, etc.' },
    { name: 'Clothing', description: 'Clothes, shoes, accessories' },
    { name: 'Sports & Fitness', description: 'Sports equipment and gym gear' },
    { name: 'Kitchen', description: 'Kitchen appliances and utensils' },
    { name: 'Stationery', description: 'Pens, notebooks, art supplies' },
    { name: 'Other', description: 'Everything else' },
  ];

  console.log('\n📦 Adding listing categories...');

  for (const category of categories) {
    const existing = await prisma.category.findUnique({
      where: { name: category.name },
    });

    if (!existing) {
      await prisma.category.create({
        data: category,
      });
      console.log(`  ✅ Added: ${category.name}`);
    } else {
      console.log(`  ⏭️  Skipped: ${category.name} (already exists)`);
    }
  }

  // Seed initial super admin account
  console.log('\n👤 Creating super admin account...');
  
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@unixchange.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';
  const adminName = process.env.ADMIN_NAME || 'Super Admin';

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, SALT_ROUNDS);
    
    await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: adminName,
        passwordHash,
        role: 'ADMIN',
        verified: true, // Admin is pre-verified
      },
    });
    
    console.log(`  ✅ Created super admin account:`);
    console.log(`     Email: ${adminEmail}`);
    console.log(`     Password: ${adminPassword}`);
    console.log(`     ⚠️  IMPORTANT: Change this password after first login!`);
  } else {
    console.log(`  ⏭️  Skipped: Admin account already exists (${adminEmail})`);
  }

  console.log('\n✨ Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
