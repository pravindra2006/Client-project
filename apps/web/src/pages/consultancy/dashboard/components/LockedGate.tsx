import { Link } from "react-router-dom";
import { Lock, ShieldAlert } from "lucide-react";
import type { ConsultancyConfigSettings } from "@devashish/shared";
import { Badge, Button, Card, CardContent } from "@/components/ui";

export function LockedGate({
  title,
  config,
}: {
  title: string;
  config?: ConsultancyConfigSettings;
}) {
  return (
    <Card className="border-locked/30 bg-locked-soft/60">
      <CardContent className="p-8 text-center space-y-4 max-w-2xl mx-auto">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface text-locked shadow-xs">
          <Lock className="h-7 w-7" aria-hidden="true" />
        </div>
        <Badge variant="locked">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          Access Locked — Active Enrollment Required
        </Badge>
        <h2 className="font-serif text-2xl font-semibold">
          {config?.portalLockedTitle || title}
        </h2>
        <p className="text-sm text-charcoal/80">
          {config?.portalLockedDescription ??
            "Subscribe via Razorpay to unlock city-wise verified top vendors (Perfumes, Bamboo Sticks, Premix, Packaging, Machinery), direct WhatsApp & phone contacts, official Instagram/YouTube handles, and 1-on-1 business advisory calls."}
        </p>
        <Button asChild variant="consultancy" size="lg">
          <Link to="/consultancy/packages">
            {config?.portalLockedCtaLabel ?? "Unlock via Subscription Plan"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
