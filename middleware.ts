import { withAuth } from "next-auth/middleware";
import { hasPermission } from "./utils/permissions";

const protectedRoutes = {
  "/users": ["user:create"],
  "/config": ["config:description_add"],
  "/logs": ["user:delete"],
  "/topup": ["topup:send"],
  "/analytics": ["dashboard:view"],
  "/admin/roles": ["role:manage"],
};

export default withAuth({
  pages: {
    signIn: "/",
  },
  callbacks: {
    authorized: ({ req, token }) => {
      if (!token) return false;

      const pathname = req.nextUrl.pathname;

      for (const [prefix, requiredPermissions] of Object.entries(
        protectedRoutes
      )) {
        if (pathname.startsWith(prefix)) {
          const userPermissions = (token.permissions as string[]) || [];
          return hasPermission(userPermissions, requiredPermissions, "any");
        }
      }

      return true;
    },
  },
});

export const config = {
  matcher: [
    "/scans/:path*",
    "/topup/:path*",
    "/users/:path*",
    "/config/:path*",
    "/logs/:path*",
    "/analytics/:path*",
    "/admin/roles/:path*",
  ],
};
