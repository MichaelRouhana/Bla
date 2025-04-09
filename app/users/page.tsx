import getAllUsers from "@/actions/getAllUsers";
import getCurrentUser from "@/actions/getCurrentUser";
import Skeletons from "./components/Skeletons";
import { hasPermission } from "@/utils/permissions";
import getCurrentUserRole from "@/actions/getCurrentUserRole";
import dynamic from "next/dynamic";

// 💡 Dynamically import with ssr: false to force it as a client component
const DisplayUsers = dynamic(() => import("./components/DisplayUsers"), {
  ssr: false,
});

export default async function UsersPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="p-8 space-y-4">
        <Skeletons />
      </div>
    );
  }
  const currentUserRole = await getCurrentUserRole();
  if (!currentUserRole) return <>Loading...</>;

  const { permissions } = currentUserRole;
  const requiredPermissions = ["topup:send"];
  const hasTopupPermission = hasPermission(permissions, requiredPermissions);
  if (!hasTopupPermission) return <></>;
  const users = await getAllUsers();
  if (!users) {
    return (
      <div className="p-8 space-y-4">
        <Skeletons />
      </div>
    );
  }

  return <DisplayUsers users={users} />;
}
