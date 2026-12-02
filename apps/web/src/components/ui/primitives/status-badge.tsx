import { Badge, type BadgeVariant } from "./badge";

const STATUS_VARIANT_MAP: Record<string, BadgeVariant> = {
  active: "success",
  published: "success",
  captured: "success",
  confirmed: "success",
  completed: "success",
  won: "success",
  verified: "success",
  live: "champagne",
  featured: "champagne",
  draft: "default",
  pending: "default",
  new: "default",
  scheduled: "default",
  contacted: "indigo",
  quoted: "indigo",
  revoked: "locked",
  expired: "locked",
  failed: "locked",
  refunded: "locked",
  suspended: "locked",
  archived: "locked",
  cancelled: "locked",
  lost: "locked",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const variant = STATUS_VARIANT_MAP[status.toLowerCase()] ?? "outline";
  return (
    <Badge variant={variant} className={className}>
      {label ?? status}
    </Badge>
  );
}
