import getCurrentUserRole from "@/actions/getCurrentUserRole";
import prisma from "@/lib/prisma";
import { hasPermission } from "@/utils/permissions";

export default async function getAllUsers() {
  const requiredPermissions = ["user:create"];
  const currentUser = await getCurrentUserRole();

  if (!currentUser) {
    throw new Error("Not authenticated");
  }

  const { roleName, permissions } = currentUser;

  const authorized = hasPermission(permissions, requiredPermissions);

  if (!authorized) {
    throw new Error("Unauthorized: You do not have permission to view users");
  }

  // ✅ Authorized — fetch all users
  const users = await prisma.user.findMany({
    include: {
      role: true,
      scans: true,
    },
  });

  return users;
}
