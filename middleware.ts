import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/", // Redirect unauthenticated users to the sign-in page
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/expenses/:path*",
    "/transactions/:path*",
    "/savings/:path*",
    "/categories/:path*",
    "/scans/:path*",
  ],
};
