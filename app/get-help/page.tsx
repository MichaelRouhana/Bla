import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
        <Info className="w-6 h-6 text-primary" />
        Get Help & Latest Updates (v2.0)
      </h1>

      <Separator className="mb-6" />

      <div className="space-y-6">
        {updates.map((update, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Sparkles className="w-4 h-4 text-muted-foreground" />
                {update.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-2">
                {update.description}
              </p>
              <p className="text-xs text-right text-muted-foreground italic">
                {update.date}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Separator className="my-6" />
        <h2 className="text-lg font-semibold mb-2">Need more help?</h2>
        <p className="text-sm text-muted-foreground mb-4">
          If you are experiencing issues or have suggestions, feel free to reach
          out to our team.
        </p>
      </div>
    </div>
  );
}
