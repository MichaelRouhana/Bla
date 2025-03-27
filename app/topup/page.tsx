import getAllUsers from "@/actions/getAllUsers";
import getCurrentUser from "@/actions/getCurrentUser";
import { hasPermission } from "@/utils/permissions";
import getCurrentUserRole from "@/actions/getCurrentUserRole";
import TopupForm from "./components/TopupForm";

export default async function TopupPage() {
  const users = await getAllUsers();
  const user = await getCurrentUser();
  const currentUserRole = await getCurrentUserRole();
  if (!currentUserRole) return <>Loading...</>;

  const { permissions } = currentUserRole;
  const requiredPermissions = ["topup:send"];
  const hasTopupPermission = hasPermission(permissions, requiredPermissions);

  if (!user) return <>Loading...</>;

  if (!hasTopupPermission)
    return (
      <div className="p-8 text-center text-red-600 font-semibold">
        Please contact support to purchase more credits.
      </div>
    );

  return <TopupForm currentUser={user} users={users} />;
}
