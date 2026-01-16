import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const allPermissions = [
  "scan:brokenLink",
  "scan:externalLink",
  "scan:businessInfo",
  "topup:send",
  "user:create",
  "user:delete",
  "user:patch",
  "user:update",
  "user:view_all",
  "dashboard:view",
  "config:description_add",
  "config:description_delete",
  "role:manage",
];

const superAdminEmails = [
  "charbelabounader@adontechnologies.com",
  "rawad@adontechnologies.com",
  "admin@example.com",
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

  // 3. Create USER role and assign appropriate permissions
  const userRole = await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: { name: "USER" },
  });

  // Users get scan permissions, dashboard view permission, and topup permission
  const userPermissions = all.filter((p) => 
    p.name.startsWith("scan:") || 
    p.name === "dashboard:view" || 
    p.name === "topup:send"
  );
  
  for (const perm of userPermissions) {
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

  // 4. Create default admin user
  const adminEmail = "admin@example.com";
  const adminPassword = "admin123";
  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      roleId: superAdminRole.id,
    },
    create: {
      email: adminEmail,
      name: "Admin",
      hashedPassword,
      credits: 100,
      roleId: superAdminRole.id,
    },
  });

  console.log(`✅ Admin user created/updated: ${adminUser.email}`);

  // 5. Update existing users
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
  console.log(`Created ${allPermissions.length} permissions`);
  console.log("SUPER_ADMIN role: All permissions");
  console.log("USER role: Scan permissions + dashboard:view + topup:send");
  console.log("\n📧 Admin Login:");
  console.log(`   Email: ${adminEmail}`);
  console.log(`   Password: ${adminPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
