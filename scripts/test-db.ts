import { prisma } from "../lib/db";

async function main() {
  try {
    const count = await prisma.legalDocument.count();
    console.log(`Successfully connected! Found ${count} legal documents.`);
    
    const userCount = await prisma.user.count();
    console.log(`Found ${userCount} users.`);
    
  } catch (error) {
    console.error("Database connection failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
