import { SparklesIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** "Part of Pro" note with a link to upgrade in the LMS when there is one (lib/payments). */
export function UpgradeNote({ children, upgradeUrl }: { children: React.ReactNode; upgradeUrl: string | null }) {
  return (
    <Alert variant="warning">
      <SparklesIcon aria-hidden />
      <AlertDescription className="text-foreground">
        {children}{" "}
        {upgradeUrl ? (
          <a href={upgradeUrl} target="_blank" rel="noopener" className="font-medium underline underline-offset-4">
            Upgrade to Pro
          </a>
        ) : (
          "Upgrade to Pro from your LMS account."
        )}
      </AlertDescription>
    </Alert>
  );
}
