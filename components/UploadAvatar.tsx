"use client";

import { uploadProfilePicture } from "@/utils/uploadProfilePicture";
import { useSession } from "next-auth/react";

export default function UploadAvatar() {
  const { data: session } = useSession();

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session?.user.id) return;

    const url = await uploadProfilePicture(file, session.user.id);

    // ✅ Optionally update user in your DB with the image URL
    await fetch("/api/user/update-profile-picture", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: url }),
    });
  };

  return (
    <input
      type="file"
      accept="image/*"
      onChange={handleChange}
      className="mt-2"
    />
  );
}
