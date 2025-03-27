import getCurrentUser from "@/actions/getCurrentUser";
import React from "react";
import NotificationButton from "./components/NotificationButton";
import UploadImage from "./components/UploadImage";

const Page = async () => {
  const currentUser = await getCurrentUser();

  if (!currentUser) return <>Loading...</>;

  return (
    <>
      <span>Your role: {currentUser.role?.name}</span>
      <UploadImage />
      <NotificationButton userId={currentUser.id} />
    </>
  );
};

export default Page;
