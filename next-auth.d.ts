import NextAuth from "next-auth";

declare module "next-auth" {
  interface DefaultJWT {
    id: string;
    username?: string;
    sub?: string;
    email?: string | null;
  }

  interface Session {
    user: {
      id: string;
      username?: string;
      email?: string;
      avatar?: string;
    };
  }

  interface User {
    id: string;
  }
}
