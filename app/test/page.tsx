import getCurrentUser from "@/actions/getCurrentUser";
import React from "react";
import NotificationButton from "./components/NotificationButton";
import UploadImage from "./components/UploadImage";
import ButtonTest from "./components/ButtonTest";
import { Box, Typography, Stack, Divider } from "@mui/material";

const Page = async () => {
  const currentUser = await getCurrentUser();

  if (!currentUser) return <Typography>Loading...</Typography>;

  return (
    <Box sx={{ p: 4, maxWidth: "1200px", mx: "auto" }}>
      <Typography variant="h3" component="h1" sx={{ fontWeight: "bold", mb: 4 }}>
        Test Page
      </Typography>
      
      <Stack spacing={4}>
        <Box>
          <Typography variant="h5" component="h2" sx={{ fontWeight: "600", mb: 2 }}>
            User Information
          </Typography>
          <Typography variant="body1" sx={{ color: "#f2f2f2" }}>
            Your role: {currentUser.role?.name}
          </Typography>
        </Box>

        <Divider />

        <Box>
          <Typography variant="h5" component="h2" sx={{ fontWeight: "600", mb: 2 }}>
            Upload Test
          </Typography>
          <UploadImage />
        </Box>

        <Divider />

        <Box>
          <Typography variant="h5" component="h2" sx={{ fontWeight: "600", mb: 2 }}>
            Notification Test
          </Typography>
          <NotificationButton userId={currentUser.id} />
        </Box>

        <Divider />

        <ButtonTest />
      </Stack>
    </Box>
  );
};

export default Page;
