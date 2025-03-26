import { PrismaClient, transactionType } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();

  for (const user of users) {
    // Update user's credits to 1 if it's not already 1
    await prisma.user.update({
      where: { id: user.id },
      data: { credits: 1 },
    });

    // Create a credit transaction of type TOPUP
    await prisma.creditTransaction.create({
      data: {
        userId: user.id,
        type: "add",
        amount: 1,
        reason: transactionType.TOPUP,
      },
    });

    console.log(
      `✅ Updated ${user.email} with 1 credit and created top-up transaction`
    );
  }
}

main()
  .catch((err) => {
    console.error("❌ Seeding error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
