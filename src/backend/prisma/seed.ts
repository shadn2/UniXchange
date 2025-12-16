import { PrismaClient } from '../src/generated/prisma/client';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // Seed allowed domains
  const domains = [
    { domain: 'dcu.ie', description: 'Dublin City University' },
    { domain: 'mail.dcu.ie', description: 'Dublin City University (Mail)' },
    // Add more universities as needed
    // { domain: 'tcd.ie', description: 'Trinity College Dublin' },
    // { domain: 'ucd.ie', description: 'University College Dublin' },
  ];

  console.log('📧 Adding allowed email domains...');
  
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
