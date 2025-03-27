import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const allPermissions = [
  "scan:brokenLink",
  "scan:externalLink",
  "scan:businessInfo",
  "topup:send",
  "user:create",
  "user:delete",
  "user:patch",
];

const superAdminEmails = [
  "charbelabounader@adontechnologies.com",
  "rawad@adontechnologies.com",
];

async function main() {
  // 1. Create all permissions
  for (const name of allPermissions) {
    await prisma.permission.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const all = await prisma.permission.findMany();

  // 2. Create SUPER_ADMIN role and assign all permissions
  const superAdminRole = await prisma.role.upsert({
    where: { name: "SUPER_ADMIN" },
    update: {},
    create: { name: "SUPER_ADMIN" },
  });

  for (const perm of all) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: superAdminRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: superAdminRole.id,
        permissionId: perm.id,
      },
    });
  }

  // 3. Create USER role and assign scan-only permissions
  const userRole = await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: { name: "USER" },
  });

  const scanPerms = all.filter((p) => p.name.startsWith("scan:"));
  for (const perm of scanPerms) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: userRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: userRole.id,
        permissionId: perm.id,
      },
    });
  }

  // 4. Update existing users
  const users = await prisma.user.findMany();

  for (const user of users) {
    const isSuperAdmin = superAdminEmails.includes(user.email);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        roleId: isSuperAdmin ? superAdminRole.id : userRole.id,
      },
    });
  }

  console.log("Seed completed ✅");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
