import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const CARD_BRANDS = [
  { name: 'Amazon', logo_url: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg', sort_order: 1 },
  { name: 'iTunes / Apple', logo_url: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg', sort_order: 2 },
  { name: 'Google Play', logo_url: 'https://upload.wikimedia.org/wikipedia/commons/d/d7/Google_Play_Logo_(2022).svg', sort_order: 3 },
  { name: 'Steam', logo_url: null, sort_order: 4 },
  { name: 'Walmart', logo_url: null, sort_order: 5 },
  { name: 'Target', logo_url: null, sort_order: 6 },
  { name: 'eBay', logo_url: null, sort_order: 7 },
  { name: 'Razer Gold', logo_url: null, sort_order: 8 },
  { name: 'Sephora', logo_url: null, sort_order: 9 },
  { name: 'Nike', logo_url: null, sort_order: 10 },
  { name: 'Nordstrom', logo_url: null, sort_order: 11 },
  { name: 'GameStop', logo_url: null, sort_order: 12 },
  { name: 'Xbox', logo_url: null, sort_order: 13 },
  { name: 'PlayStation', logo_url: null, sort_order: 14 },
  { name: 'Netflix', logo_url: null, sort_order: 15 },
  { name: 'Spotify', logo_url: null, sort_order: 16 },
  { name: 'American Express', logo_url: null, sort_order: 17 },
  { name: 'Visa Gift Card', logo_url: null, sort_order: 18 },
  { name: 'Vanilla Visa', logo_url: null, sort_order: 19 },
  { name: 'Macy\'s', logo_url: null, sort_order: 20 },
  { name: 'Best Buy', logo_url: null, sort_order: 21 },
  { name: 'Home Depot', logo_url: null, sort_order: 22 },
  { name: 'Foot Locker', logo_url: null, sort_order: 23 },
  { name: 'Starbucks', logo_url: null, sort_order: 24 },
  { name: 'DoorDash', logo_url: null, sort_order: 25 },
  { name: 'Uber', logo_url: null, sort_order: 26 },
  { name: 'Airbnb', logo_url: null, sort_order: 27 },
  { name: 'Roblox', logo_url: null, sort_order: 28 },
  { name: 'Fortnite', logo_url: null, sort_order: 29 },
  { name: 'One Vanilla', logo_url: null, sort_order: 30 },
];

const DENOMINATIONS = [10, 25, 50, 100, 200, 500];
const CARD_TYPES = ['Physical Card', 'eCode'];

// Base rate: ₦1,400 per dollar (below market of ~₦1,550)
const BASE_RATE = 1400;

async function main() {
  console.log('🌱 Seeding database...');

  // Create super admin
  const adminPassword = await bcrypt.hash('Admin@123456', 12);
  const adminPin = await bcrypt.hash('000000', 10);

  const admin = await prisma.user.upsert({
    where: { phone: '+2348000000000' },
    update: {},
    create: {
      phone: '+2348000000000',
      email: 'admin@cardswap.ng',
      password_hash: adminPassword,
      pin_hash: adminPin,
      full_name: 'Super Admin',
      role: 'SUPER_ADMIN',
      kyc_status: 'VERIFIED',
      referral_code: 'ADMIN001',
    },
  });

  await prisma.walletAccount.upsert({
    where: { user_id: admin.id },
    update: {},
    create: { user_id: admin.id, balance: 0 },
  });

  console.log('✅ Admin created:', admin.email);

  // Seed card brands
  for (const brand of CARD_BRANDS) {
    const created = await prisma.cardBrand.upsert({
      where: { name: brand.name },
      update: { logo_url: brand.logo_url, sort_order: brand.sort_order },
      create: brand,
    });

    // Seed rates for each brand
    for (const type of CARD_TYPES) {
      for (const denom of DENOMINATIONS) {
        // Slightly adjust rate by card type (eCodes pay slightly more)
        const typeMultiplier = type === 'eCode' ? 1.02 : 1.0;
        const rate = Math.round(BASE_RATE * typeMultiplier);

        await prisma.cardRate.upsert({
          where: {
            card_brand_id_card_type_denomination: {
              card_brand_id: created.id,
              card_type: type,
              denomination: denom,
            },
          },
          update: { rate_per_dollar: rate, is_active: true },
          create: {
            card_brand_id: created.id,
            card_type: type,
            denomination: denom,
            rate_per_dollar: rate,
            is_active: true,
          },
        });
      }
    }

    console.log(`  ✅ ${brand.name} — rates seeded`);
  }

  console.log('\n🎉 Seed complete!');
  console.log('   Admin login: +2348000000000');
  console.log('   Admin password: Admin@123456');
  console.log('   Admin PIN: 000000');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => await prisma.$disconnect());
