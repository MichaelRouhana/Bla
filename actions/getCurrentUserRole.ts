import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";

export default async function getCurrentUserRole() {
  const session = await getServerSession(authOptions);
  const userId = session?.user.id;

  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      role: {
        select: {
          name: true,
          permissions: {
            select: {
              permission: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user?.role) return null;

  const roleName: string = user.role.name;
  const permissions: string[] = user.role.permissions.map(
    (rp) => rp.permission.name
  );

  return { roleName, permissions };
}
