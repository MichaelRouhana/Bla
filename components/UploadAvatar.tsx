"use client";

import { uploadProfilePicture } from "@/utils/uploadProfilePicture";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { 
  Button, 
  Box, 
  Snackbar, 
  Alert 
} from "@mui/material";
import { CloudUpload } from "@mui/icons-material";

export default function UploadAvatar() {
  const { data: session } = useSession();
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session?.user.id) return;

    setUploading(true);
    
    try {
      const url = await uploadProfilePicture(file, session.user.id);

      // ✅ Update the database with the new image URL
      await fetch("/api/user/update-profile-picture", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: url }),
      });

      setOpenSnackbar(true);
      
      // Refresh the page to show the new profile picture
      setTimeout(() => {
        window.location.reload();
      }, 2000);

    } catch (error) {
      console.error("Error uploading avatar:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setOpenSnackbar(false);
  };

  if (!session?.user.id) return null;

  return (
    <Box sx={{ mt: 2 }}>
      <Button
        component="label"
        variant="contained"
        startIcon={<CloudUpload />}
        disabled={uploading}
        sx={{
          backgroundColor: 'primary.main',
          '&:hover': {
            backgroundColor: 'primary.dark',
          },
        }}
      >
        {uploading ? 'Uploading...' : 'Upload Avatar'}
        <input
          type="file"
          accept="image/*"
          onChange={handleChange}
          hidden
        />
      </Button>
      
      <Snackbar
        open={openSnackbar}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity="success" sx={{ width: '100%' }}>
          Avatar uploaded successfully!
        </Alert>
      </Snackbar>
    </Box>
  );
}
