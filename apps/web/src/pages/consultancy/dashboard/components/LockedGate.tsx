import { Link } from "react-router-dom";
import { Lock, ShieldAlert } from "lucide-react";
import type {
  ConsultancyConfigSettings,
  ContextualUpgradePromptDto,
} from "@devashish/shared";
import { Badge, Button, Card, CardContent } from "@/components/ui";

export function LockedGate({
  title,
  config,
  upgradePrompt,
}: {
  title: string;
  config?: ConsultancyConfigSettings;
  upgradePrompt?: ContextualUpgradePromptDto;
}) {
  const highlights: string[] = [];
  if (upgradePrompt?.additionalVendorContacts) {
    highlights.push(
      `Unlock ${upgradePrompt.additionalVendorContacts} verified supplier contacts`,
    );
  }
  if (upgradePrompt?.additionalModules) {
    highlights.push(
      `Access ${upgradePrompt.additionalModules} manufacturing & business modules`,
    );
  }
  if (upgradePrompt?.additionalAdvisoryCredits) {
    highlights.push(
      `Get ${upgradePrompt.additionalAdvisoryCredits} 1-on-1 advisory credits`,
    );
  }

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
            "Subscribe via Razorpay to unlock city-wise verified top vendors, direct WhatsApp & phone contacts, official social handles, learning modules, and 1-on-1 advisory calls."}
        </p>
        {highlights.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-2">
            {highlights.map((h, i) => (
              <Badge key={i} variant="indigo">
                {h}
              </Badge>
            ))}
          </div>
        ) : null}
        <Button asChild variant="consultancy" size="lg">
          <Link to="/consultancy/packages">
            {config?.portalLockedCtaLabel ?? "Unlock via Subscription Plan"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
