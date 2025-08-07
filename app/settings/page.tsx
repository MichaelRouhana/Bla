"use client";

import { Box, Button, Typography, TextField } from "@mui/material";
import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { uploadProfilePicture } from "@/utils/uploadProfilePicture";
import { toast } from "@/components/ui/sonner";

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageKey, setImageKey] = useState(Date.now()); // For cache-busting

  // Initialize name when session loads
  useEffect(() => {
    console.log("🔄 Session changed:", {
      hasSession: !!session,
      userId: session?.user?.id,
      username: session?.user?.username,
      email: session?.user?.email,
      image: session?.user?.image,
    });
    
    if (session?.user?.username) {
      setName(session.user.username);
    }
  }, [session]);

  // Clean up preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleProfilePictureChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    
    // Create preview URL
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl); // Clean up previous preview
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleSaveChanges = async () => {
    if (!session?.user.id) return;

    try {
      setSaving(true);
      let imageUrl = null;

      // Upload profile picture if one was selected
      if (selectedFile) {
        console.log("Uploading profile picture...");
        imageUrl = await uploadProfilePicture(selectedFile, session.user.id);
        console.log("Profile picture uploaded, URL:", imageUrl);

        // Update profile picture in database
        const imageRes = await fetch("/api/user/update-profile-picture", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: imageUrl }),
        });

        if (!imageRes.ok) {
          const errorData = await imageRes.json();
          console.error("Failed to update profile picture:", errorData);
          throw new Error(errorData.error || "Failed to update profile picture");
        }
      }

      // Update name
      console.log("Updating name:", name);
      const nameRes = await fetch("/api/user/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (!nameRes.ok) {
        const errorData = await nameRes.json();
        console.error("Failed to update name:", errorData);
        throw new Error(errorData.error || "Failed to update name");
      }

      toast.success("Profile updated successfully!");
      
      // Update the NextAuth session with both new name and image
      if (session) {
        await update({
          ...session,
          user: {
            ...session.user,
            username: name.trim(),
            ...(imageUrl && { image: imageUrl }),
          },
        });
        console.log("Session updated successfully");
      }

      // Clear the selected file and preview
      if (selectedFile) {
        setSelectedFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(null);
        setImageKey(Date.now()); // Force image refresh
      }

    } catch (error) {
      console.error("Profile update error:", error);
      toast.error("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  // Get the display image URL with cache-busting
  const getDisplayImageUrl = () => {
    console.log("🖼️ Image source check:", {
      sessionImage: session?.user?.image,
      previewUrl,
      imageKey,
    });
    
    // Show preview if file is selected
    if (previewUrl) {
      console.log("✅ Using preview URL:", previewUrl);
      return previewUrl;
    }
    
    // Otherwise use session image
    if (session?.user?.image) {
      const imageWithCache = `${session.user.image}?t=${imageKey}`;
      console.log("✅ Using session image with cache bust:", imageWithCache);
      return imageWithCache;
    }
    
    console.log("❌ Using placeholder image - no image sources available");
    return "/placeholder.png";
  };

  const displayUrl = getDisplayImageUrl();
  console.log("Final display URL:", displayUrl);

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        minHeight: "100%",
        py: 8,
        px: 2,
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: "560px",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 4,
        }}
      >
        <Typography variant="h4" fontWeight={700} sx={{ color: "var(--foreground)" }}>
          Settings
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            width: "100%",
            gap: 3,
          }}
        >
          <Box
            component="img"
            src={displayUrl}
            alt="Profile"
            key={imageKey} // Force re-render when image changes
            onError={(e) => {
              console.log("Image failed to load:", displayUrl);
              // Fallback to placeholder if image fails to load
              e.currentTarget.src = "/placeholder.png";
            }}
            onLoad={() => {
              console.log("Image loaded successfully:", displayUrl);
            }}
            sx={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              objectFit: "cover",
              border: "2px solid #ccc",
            }}
          />

          <Box>
            <Typography variant="body1" fontWeight={600} sx={{ color: "var(--foreground)" }}>
              Change Profile Picture
            </Typography>
            <Box
              component="input"
              type="file" 
              accept="image/*"
              onChange={handleProfilePictureChange}
              disabled={saving}
              sx={{
                color: "var(--foreground)",
                "&::file-selector-button": {
                  color: "#000000",
                },
                "&::before": {
                  color: "var(--foreground)",
                },
                "&::after": {
                  color: "var(--foreground)",
                }
              }}
            />
            {selectedFile && (
              <Typography variant="caption" sx={{ color: "var(--primary)" }}>
                New image selected: {selectedFile.name}
              </Typography>
            )}
            <Box mt={1}>
              <Typography variant="caption" sx={{ color: "var(--muted-foreground)" }}>
                Current: {session?.user?.image || "No image"}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ width: "100%" }}>
          <Typography variant="subtitle2" mb={1} sx={{ color: "var(--foreground)" }}>
            Name
          </Typography>
          <TextField
            fullWidth
            size="small"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            sx={{
              "& .MuiInputLabel-root": { color: "var(--foreground)" },
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--input)",
                "& fieldset": { borderColor: "var(--border)" },
                "&:hover fieldset": { borderColor: "var(--ring)" },
                "&.Mui-focused fieldset": { borderColor: "var(--ring)" },
                "& input": { color: "var(--foreground)" },
                "& input::placeholder": { color: "var(--muted-foreground)", opacity: 0.7 },
              },
            }}
          />
        </Box>

        <Button
          variant="contained"
          onClick={handleSaveChanges}
          sx={{ alignSelf: "flex-start" }}
          disabled={saving || !name.trim()}
        >
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </Box>
    </Box>
  );
}
