import getAllUsers from "@/actions/getAllUsers";
import getCurrentUser from "@/actions/getCurrentUser";
import Skeletons from "./components/Skeletons";
import DisplayUsers from "./components/DisplayUsers";

export default async function UsersPage() {
  const users = await getAllUsers();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="p-8 space-y-4">
        <Skeletons />
      </div>
    );
  }

  if (!users) {
    return (
      <div className="p-8 space-y-4">
        <Skeletons />
      </div>
    );
  }

  return <DisplayUsers user={user} users={users} />;
}
