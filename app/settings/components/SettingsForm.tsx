"use client";

import React from "react";
import { useState } from "react";
import { 
  TextField, 
  Button, 
  Avatar, 
  Typography, 
  Box, 
  Stack,
  CircularProgress
} from "@mui/material";
import { toast } from "@/components/ui/sonner";
import { uploadProfilePicture } from "@/utils/uploadProfilePicture";
import { useSession } from "next-auth/react";
import { User } from "@prisma/client";

interface SettingsFormProps {
  user: User;
}

const SettingsForm: React.FC<SettingsFormProps> = ({ user }) => {
  const { data: session, update } = useSession();
  const [name, setName] = useState(user.name as string);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleProfilePictureChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  // Clean up preview URL on unmount
  React.useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSave = async () => {
    try {
      setSaving(true);
      let imageUrl = null;

      // Upload profile picture if one was selected
      if (selectedFile) {
        console.log("Uploading profile picture...");
        imageUrl = await uploadProfilePicture(selectedFile, user.id);
        console.log("Profile picture uploaded, URL:", imageUrl);

        // Update profile picture in database
        const imageRes = await fetch("/api/user/update-profile-picture", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: imageUrl }),
        });

        if (!imageRes.ok) {
          const errorData = await imageRes.text();
          console.error("Failed to update profile picture:", errorData);
          throw new Error(`Failed to update profile picture: ${errorData}`);
        }
      }

      // Update name
      console.log("Updating user name to:", name);
      const nameRes = await fetch("/api/user/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (!nameRes.ok) {
        const errorData = await nameRes.text();
        console.error("Failed to update name:", errorData);
        throw new Error(`Failed to update name: ${errorData}`);
      }

      console.log("Profile updated successfully");
      toast.success("Profile updated successfully!");
      
      // Update the session with both new name and image
      if (session) {
        await update({
          ...session,
          user: {
            ...session.user,
            username: name,
            ...(imageUrl && { image: imageUrl }),
          },
        });
      }

      // Clear the selected file and preview
      if (selectedFile) {
        setSelectedFile(null);
        setPreviewUrl(null);
      }

    } catch (error) {
      console.error("Profile update error:", error);
      toast.error("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  // Debug current image URLs
  console.log("Current image URLs:", {
    sessionImage: session?.user?.image,
    userImage: user.image,
    fallback: "/placeholder.png"
  });

  return (
    <Box
      sx={{
        maxWidth: 672, // equivalent to max-w-2xl (42rem = 672px)
        mx: "auto",
        p: 3,
      }}
    >
      <Stack spacing={3}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: "bold" }}>
          Settings
        </Typography>

        {/* Profile Picture */}
        <Stack direction="row" spacing={3} alignItems="center">
          <Avatar
            src={previewUrl || `${session?.user?.image || user.image || "/placeholder.png"}${(session?.user?.image || user.image) ? `?t=${Date.now()}` : ""}`}
            sx={{ width: 64, height: 64 }}
          >
            {user.name?.[0] || "U"}
          </Avatar>

          <Box>
            <Typography variant="body2" sx={{ mb: 1, display: "block" }}>
              Change Profile Picture
            </Typography>
            <TextField
              type="file"
              inputProps={{ accept: "image/*" }}
              onChange={handleProfilePictureChange}
              disabled={saving}
              size="small"
            />
            {selectedFile && (
              <Typography variant="caption" sx={{ display: "block", mt: 1, color: "primary.main" }}>
                New image selected: {selectedFile.name}
              </Typography>
            )}
            <Typography variant="caption" sx={{ display: "block", mt: 1, color: "text.secondary" }}>
              Current: {session?.user?.image || user.image ? "Custom image" : "No image"}
            </Typography>
          </Box>
        </Stack>

        {/* Name */}
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Name
          </Typography>
          <TextField
            fullWidth
            value={name}
            onChange={(e) => setName(e.target.value)}
            size="small"
            disabled={saving}
          />
        </Box>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          variant="contained"
          sx={{ alignSelf: "flex-start" }}
          disabled={saving}
        >
          {saving ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <CircularProgress size={16} />
              Saving...
            </Box>
          ) : (
            "Save Changes"
          )}
        </Button>
      </Stack>
    </Box>
  );
};

export default SettingsForm;
