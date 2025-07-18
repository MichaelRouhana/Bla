import bcrypt from "bcrypt";
import { AuthOptions } from "next-auth";
import prisma from "@/lib/prisma";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";

interface UserWithPermissions {
  id: string;
  name: string | null;
  email: string;
  image?: string | null;
  permissions: string[];
}

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          console.log("🔑 Received credentials:", credentials);

          if (!credentials?.email || !credentials?.password) {
            console.log("❌ Missing email or password");
            return null;
          }

          const email = credentials.email.toLowerCase();
          console.log("🔎 Looking for user with email:", email);

          const user = await prisma.user.findUnique({
            where: { email },
            include: {
              role: {
                include: {
                  permissions: {
                    select: {
                      permission: { select: { name: true } },
                    },
                  },
                },
              },
            },
          });

          console.log("👤 Found user:", user);

          if (!user) {
            console.log("❌ User not found");
            return null;
          }

          if (!user.hashedPassword) {
            console.log("❌ User has no password");
            return null;
          }

          const isCorrect = await bcrypt.compare(
            credentials.password,
            user.hashedPassword
          );

          console.log("✅ Password match:", isCorrect);

          if (!isCorrect) {
            console.log("❌ Incorrect password");
            return null;
          }

          const permissions = user.role?.permissions?.map(
            (p) => p.permission.name
          ) || [];

          console.log("🛡️ Permissions:", permissions);

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            permissions,
          } as UserWithPermissions;
        } catch (err) {
          console.error("💥 Error in authorize:", err);
          return null;
        }
      },
    }),
  ],
  debug: process.env.NODE_ENV === "development",
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async session({ session, token }) {
      console.log("👤 Session Callback triggered with token:", {
        tokenId: token.id,
        tokenName: token.name,
        tokenEmail: token.email,
        tokenImage: token.image,
        tokenPermissions: token.permissions
      });

      session.user = {
        id: token.id as string,
        username: token.name as string,
        email: token.email as string,
        image: token.image as string,
        permissions: token.permissions as string[],
      };

      console.log("👤 Session Callback returning session user:", {
        id: session.user.id,
        username: session.user.username,
        email: session.user.email,
        image: session.user.image,
        permissionsCount: session.user.permissions?.length || 0
      });

      return session;
    },
    async jwt({ token, user, trigger, session }) {
      console.log("🔑 JWT Callback triggered:", { 
        trigger, 
        hasUser: !!user, 
        hasSession: !!session,
        tokenId: token.id,
        currentTokenImage: token.image 
      });

      // If user is signing in for the first time
      if (user) {
        const u = user as UserWithPermissions;
        token.id = u.id;
        token.name = u.name;
        token.email = u.email;
        token.image = u.image;
        token.permissions = u.permissions;
        console.log("✅ Initial user sign-in, token image set to:", token.image);
      }

      // If session is being updated or triggered manually
      if (trigger === "update" || session) {
        console.log("🔄 Session update triggered, fetching fresh user data...");
        
        if (token.id) {
          try {
            // Fetch fresh user data from database
            const freshUser = await prisma.user.findUnique({
              where: { id: token.id as string },
              include: {
                role: {
                  include: {
                    permissions: {
                      select: {
                        permission: { select: { name: true } },
                      },
                    },
                  },
                },
              },
            });

            console.log("📊 Fresh user data from DB:", {
              found: !!freshUser,
              name: freshUser?.name,
              email: freshUser?.email,
              image: freshUser?.image,
            });

            if (freshUser) {
              token.name = freshUser.name;
              token.email = freshUser.email;
              token.image = freshUser.image;
              token.permissions = freshUser.role?.permissions?.map(
                (p) => p.permission.name
              ) || [];
              console.log("✅ Token updated with fresh DB data, image:", token.image);
            }
          } catch (error) {
            console.error("❌ Error refreshing user data in JWT callback:", error);
          }
        }

        // If session update provides new data, use it
        if (session?.user) {
          console.log("🔧 Applying session update data:", session.user);
          if (session.user.image !== undefined) {
            token.image = session.user.image;
            console.log("✅ Token image updated from session to:", token.image);
          }
          if (session.user.username !== undefined) {
            token.name = session.user.username;
            console.log("✅ Token name updated from session to:", token.name);
          }
        }
      }

      console.log("🔑 JWT Callback returning token with image:", token.image);
      return token;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
