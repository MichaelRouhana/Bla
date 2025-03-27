"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { uploadProfilePicture } from "@/utils/uploadProfilePicture";
import { User } from "@prisma/client";

interface SettingsFormProps {
  user: User;
}
const SettingsForm: React.FC<SettingsFormProps> = ({ user }) => {
  const [name, setName] = useState(user.name as string);
  const [uploading, setUploading] = useState(false);

  const handleProfilePictureChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    try {
      setUploading(true);
      const url = await uploadProfilePicture(file, user.id);

      const res = await fetch("/api/user/update-profile-picture", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: url }),
      });

      if (!res.ok) throw new Error();

      toast.success("Profile picture updated!");
    } catch {
      toast.error("Failed to update profile picture.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      const res = await fetch("/api/user/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) throw new Error();

      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to update profile.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* Profile Picture */}
      <div className="flex items-center gap-6">
        <Avatar className="h-16 w-16">
          <AvatarImage src={user.image || "/placeholder.png"} />
          <AvatarFallback>{user.name?.[0] || "U"}</AvatarFallback>
        </Avatar>

        <div>
          <Label htmlFor="profilePicture" className="mb-1 block">
            Change Profile Picture
          </Label>
          <Input
            id="profilePicture"
            type="file"
            accept="image/*"
            onChange={handleProfilePictureChange}
            disabled={uploading}
          />
          {uploading && (
            <p className="text-xs text-muted-foreground mt-1">Uploading...</p>
          )}
        </div>
      </div>

      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={user.name as string}
        />
      </div>

      {/* Save Button */}
      <Button onClick={handleSave}>Save Changes</Button>
    </div>
  );
};

export default SettingsForm;
