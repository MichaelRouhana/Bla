import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";

export default async function getUserNotifications() {
  const session = await getServerSession(authOptions);

  const notifications = await prisma.notification.findMany({
    where: {
      userId: session?.user.id as string,
    },
  });

  return notifications;
}
