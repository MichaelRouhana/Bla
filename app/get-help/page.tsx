import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Box, Container, Divider, Stack, Typography } from "@mui/material";
import { Sparkles, Info } from "lucide-react";

const updates = [
  {
    title: "Background Scanning",
    description:
      "Scans now run entirely in the background—close the app and return anytime to view your results without interruption.",
    date: "March 25, 2025",
  },
  {
    title: "Notifications System",
    description:
      "Stay informed with real-time push notifications, unread message badges.",
    date: "March 30, 2025",
  },
  {
    title: "Faster Scanning Performance",
    description:
      "Significant performance improvements make scans faster and results easier to read and navigate.",
    date: "April 4, 2025",
  },
  {
    title: "Accurate Progress Tracking",
    description:
      "Scan progress is now calculated based on pages crawled vs. total pages—giving you a clearer view of what is happening.",
    date: "April 7, 2025",
  },
  {
    title: "Save Scan Logs",
    description:
      "Scan logs are now saved once for each scan, so now you can re-visit the same scan without losing progress.",
    date: "April 7, 2025",
  },
];

export default function GetHelpPage() {
  return (
    <Container maxWidth="md" sx={{ py: 10, px: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 6 }}>
        <Info size={24} color="currentColor" style={{ color: 'var(--primary)' }} />
        <Typography variant="h3" component="h1" sx={{ fontWeight: 'bold', color: 'var(--foreground)' }}>
          Get Help & Latest Updates (v2.0)
        </Typography>
      </Box>

      <Divider sx={{ mb: 6 }} />

      <Stack spacing={6}>
        {updates.map((update, index) => (
          <Card key={index} sx={{ backgroundColor: 'var(--card)' }}>
            <CardHeader>
              <CardTitle sx={{ display: 'flex', alignItems: 'center', gap: 2, color: 'var(--primary)' }}>
                <Sparkles size={16} color="currentColor" style={{ color: 'var(--muted-foreground)' }} />
                {update.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Typography variant="body2" sx={{ color: 'var(--muted-foreground)', mb: 2 }}>
                {update.description}
              </Typography>
              <Typography variant="caption" sx={{ textAlign: 'right', color: 'var(--muted-foreground)', fontStyle: 'italic', display: 'block' }}>
                {update.date}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Stack>

      <Box sx={{ mt: 10, textAlign: 'center' }}>
        <Divider sx={{ my: 6 }} />
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 2, color: 'var(--foreground)' }}>
          Need more help?
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--muted-foreground)', mb: 4 }}>
          If you are experiencing issues or have suggestions, feel free to reach
          out to our team.
        </Typography>
      </Box>
    </Container>
  );
}
