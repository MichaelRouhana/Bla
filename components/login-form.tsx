"use client";

import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { useEffect } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Link,
  Stack,
} from "@mui/material";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

type AuthInputs = {
  username?: string;
  email: string;
  password: string;
};

export function LoginForm({
  ...props
}: React.ComponentProps<"div">) {
  const { status, update } = useSession();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<AuthInputs>();

  const onSubmit = async (data: AuthInputs) => {
    const response = await signIn("credentials", {
      ...data,
      redirect: false,
    });
    
    if (response?.ok && !response.error) {
      // Force session update first
      await update();
      
      // Force a complete page reload to ensure session synchronization
      window.location.href = "/scans";
    }
  };

  useEffect(() => {
    if (status === "authenticated") router.push("/scans");
  }, [router, status]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        width: '25%',
        mx: 'auto',
        justifyContent: 'center',
        height: '100vh',
      }}
      {...props}
    >
      <Card sx={{ backgroundColor: '#1c1917' }}>
        <CardHeader>
          <CardTitle>Login to your account</CardTitle>
          <CardDescription>Enter your email below to login to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit(onSubmit)}>
            <Stack spacing={3}>
              <TextField
                id="email"
                label="Email"
                type="email"
                placeholder="m@example.com"
                fullWidth
                {...register("email", { required: "Email is required." })}
              />
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
                  <Link
                    href="#"
                    variant="body2"
                    sx={{ textDecoration: 'underline' }}
                  >
                    Forgot your password?
                  </Link>
                </Box>
                <TextField
                  id="password"
                  label="Password"
                  type="password"
                  fullWidth
                  {...register("password", {
                    required: "Password is required.",
                  })}
                />
              </Box>
              <Stack spacing={2}>
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={isSubmitting}
                >
                  Login
                </Button>
              </Stack>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
