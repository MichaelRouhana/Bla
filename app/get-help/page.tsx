import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sparkles, Info } from "lucide-react";

const updates = [
  {
    title: "✨ Added Notifications",
    description:
      "Now you can mark all as read, see unread badges, and receive instant push notifications on your dashboard.",
    date: "March 30, 2025",
  },
  {
    title: "🚀 Speed Optimization",
    description:
      "Scanning speed has been significantly improved and the results are now clearer and easier to interpret.",
    date: "April 4, 2025",
  },
];

export default function GetHelpPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2">
        <Info className="w-6 h-6 text-primary" />
        Get Help & Latest Updates
      </h1>

      <Separator className="mb-6" />

      <div className="space-y-6">
        {updates.map((update, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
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
          If you are experiencing issues or have feedback, feel free to contact
          our team.
        </p>
      </div>
    </div>
  );
}
