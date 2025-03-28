import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { pusherServer } from "@/lib/pusher";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return new Response("Unauthorized", { status: 401 });
  }

  // 👇 Fix: parse application/x-www-form-urlencoded
  const bodyText = await req.text();
  const params = new URLSearchParams(bodyText);
  const socketId = params.get("socket_id")!;
  const channel = params.get("channel_name")!;

  const authResponse = pusherServer.authorizeChannel(socketId, channel, {
    user_id: session.user.email,
  });

  return new Response(JSON.stringify(authResponse), {
    headers: { "Content-Type": "application/json" },
  });
}
