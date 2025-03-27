import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface DefaultJWT {
    id: string;
    username?: string;
    sub?: string;
    email?: string | null;
    image: string | "";
    permissions: string[];
  }

  interface Session {
    user: {
      id: string;
      username?: string;
      email?: string;
      avatar?: string;
      image: string | "";
      permissions: string[];
    };
  }

  interface User {
    id: string;
  }
}
