/**
 * Prisma PostgreSQL Seed Script
 * Run with: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("ultrabonda2026", 10);

  const megenagna = await prisma.branch.upsert({
    where: { slug: "megenagna" },
    update: {},
    create: {
      slug: "megenagna",
      nameEn: "Megenagna Boutique",
      nameAm: "መገናኛ ቅርንጫፍ",
      addressEn: "Metebaber Building, 2nd floor, Addis Ababa",
      addressAm: "መተባበር ሕንፃ፣ 2ኛ ፎቅ፣ አዲስ አበባ",
      phone: "+251 11 667 2401",
      hoursEn: "Mon–Sun · 9:00 AM – 8:30 PM",
      hoursAm: "ሰኞ–እሁድ · 3:00 ጠዋት – 2:30 ማታ",
      verified: false,
    },
  });

  const piassa = await prisma.branch.upsert({
    where: { slug: "piassa" },
    update: {},
    create: {
      slug: "piassa",
      nameEn: "Piassa Boutique",
      nameAm: "ፒያሳ ቅርንጫፍ",
      addressEn: "Shopping Center, 3rd floor, Addis Ababa",
      addressAm: "ሾፒንግ ሴንተር፣ 3ኛ ፎቅ፣ አዲስ አበባ",
      phone: "+251 11 155 8832",
      hoursEn: "Mon–Sun · 9:30 AM – 8:00 PM",
      hoursAm: "ሰኞ–እሁድ · 3:30 ጠዋት – 2:00 ማታ",
      verified: false,
    },
  });

  await prisma.user.upsert({
    where: { phone: "+251911000001" },
    update: {},
    create: {
      name: "Mubarek Kemal",
      phone: "+251911000001",
      email: "manager@ultrabonda.et",
      passwordHash,
      role: "MANAGER",
      branchId: megenagna.id,
    },
  });

  await prisma.user.upsert({
    where: { phone: "+251911000002" },
    update: {},
    create: {
      name: "Selamawit Tadesse",
      phone: "+251911000002",
      email: "studio@ultrabonda.et",
      passwordHash,
      role: "STUDIO_STAFF",
      branchId: megenagna.id,
    },
  });

  await prisma.user.upsert({
    where: { phone: "+251911000003" },
    update: {},
    create: {
      name: "Dawit Bekele",
      phone: "+251911000003",
      email: "branch@ultrabonda.et",
      passwordHash,
      role: "BRANCH_STAFF",
      branchId: piassa.id,
    },
  });

  const bottoms = await prisma.category.upsert({
    where: { slug: "bottoms" },
    update: {},
    create: { slug: "bottoms", nameEn: "Bottoms", nameAm: "ሱሪዎች" },
  });

  const shirts = await prisma.category.upsert({
    where: { slug: "shirts" },
    update: {},
    create: { slug: "shirts", nameEn: "Shirts", nameAm: "ሸሚዞች" },
  });

  await prisma.category.upsert({
    where: { slug: "outerwear" },
    update: {},
    create: { slug: "outerwear", nameEn: "Outerwear", nameAm: "ጃኬቶች" },
  });

  const joggers = await prisma.product.upsert({
    where: { slug: "tailored-brown-fleece-joggers" },
    update: {},
    create: {
      slug: "tailored-brown-fleece-joggers",
      categoryId: bottoms.id,
      nameEn: "Tailored Brown Fleece Joggers",
      nameAm: "ቡናማ የጥራት ጆገር ሱሪ",
      descriptionEn: "Minimalist espresso brown joggers with cream drawstring waist and tapered cuffs.",
      descriptionAm: "ዘመናዊና ምቹ ቡናማ ጆገር ሱሪ፣ ክሬም ገመድ ያለው ወገብ።",
      priceEtb: "3450.00",
      compareAtEtb: "4100.00",
      status: "PUBLISHED",
      featured: true,
      isNewArrival: true,
      isDemoData: true,
      hasApproved3D: true,
    },
  });

  const shirt = await prisma.product.upsert({
    where: { slug: "sage-green-striped-shirt" },
    update: {},
    create: {
      slug: "sage-green-striped-shirt",
      categoryId: shirts.id,
      nameEn: "Sage Green Striped Button-Up Shirt",
      nameAm: "አረንጓዴ መስመር ያለው ሸሚዝ",
      descriptionEn: "Structured green and cream vertical striped button-up shirt.",
      descriptionAm: "ቀጥ ያለ አረንጓዴና ክሬም መስመር ያለው ሸሚዝ።",
      priceEtb: "2850.00",
      compareAtEtb: "3300.00",
      status: "PUBLISHED",
      featured: true,
      isNewArrival: true,
      isDemoData: true,
      hasApproved3D: true,
    },
  });

  console.log("Seeded Ultra Bonda database:", {
    branches: [megenagna.slug, piassa.slug],
    products: [joggers.slug, shirt.slug],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
