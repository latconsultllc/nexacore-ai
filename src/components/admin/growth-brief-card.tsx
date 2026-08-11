import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function GrowthBriefCard({ brief }: { brief: string }) {
  return (
    <Card className="border-accent/30 bg-accent-soft/20">
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Sparkles className="h-4 w-4 text-accent" />
        <CardTitle className="text-base font-semibold text-foreground">Today&apos;s Growth Brief</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground">{brief}</p>
      </CardContent>
    </Card>
  );
}
