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
        if (!credentials?.email || !credentials?.password) {
          throw new Error("MISSING_CREDENTIALS");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: {
            role: {
              include: {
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

        if (!user) {
          throw new Error("WRONG_EMAIL");
        }

        if (!user.hashedPassword) {
          throw new Error("PASSWORD_NOT_FOUND");
        }

        const isCorrectPassword = await bcrypt.compare(
          credentials.password,
          user.hashedPassword
        );

        if (!isCorrectPassword) {
          throw new Error("WRONG_PASSWORD");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          permissions:
            user.role.permissions.map((p) => p.permission.name) || [],
        } as UserWithPermissions;
      },
    }),
  ],
  debug: process.env.NODE_ENV === "development",
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async session({ session, token }) {
      session.user = {
        id: token.id as string,
        username: token.name as string,
        email: token.email as string,
        image: token.image as string,
        permissions: token.permissions as string[],
      };
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        const u = user as UserWithPermissions;
        token.id = u.id;
        token.name = u.name;
        token.email = u.email;
        token.image = u.image;
        token.permissions = u.permissions;
      }

      return token;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
