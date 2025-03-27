import getCurrentUser from "@/actions/getCurrentUser";
import SettingsForm from "./components/SettingsForm";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return <>Loading...</>;

  return <SettingsForm user={user} />;
}
