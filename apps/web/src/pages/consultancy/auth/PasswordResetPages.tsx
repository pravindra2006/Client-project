import * as React from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from "@/components/ui";
import { authClient } from "@/lib/auth";

function useAuthBase(): string {
  const { pathname } = useLocation();
  return pathname.startsWith("/consultancy") ? "/consultancy" : "";
}

function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="section-container flex justify-center py-12 sm:py-16">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle as="h1" className="text-2xl">
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">{children}</CardContent>
      </Card>
    </main>
  );
}

/** Step 1: request a reset link by email. */
export function ForgotPasswordPage() {
  const base = useAuthBase();
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent">(
    "idle",
  );
  const [error, setError] = React.useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setStatus("sending");
    const { error: apiError } = await authClient.requestPasswordReset({
      email: trimmed,
      redirectTo: `${window.location.origin}${base}/reset-password`,
    });
    if (apiError && apiError.status === 429) {
      setStatus("idle");
      setError("Too many attempts. Please wait a minute and try again.");
      return;
    }
    // Same message whether or not the account exists (no account enumeration).
    setStatus("sent");
  }

  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter the email you registered with and we will send you a link to choose a new password."
    >
      {status === "sent" ? (
        <Alert variant="success">
          If an account exists for {email.trim()}, a reset link is on its way.
          It expires in 1 hour. Check your spam folder if it does not arrive.
        </Alert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {error ? <Alert variant="error">{error}</Alert> : null}
          <FormField label="Email" htmlFor="forgot-email" required>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>
          <Button
            type="submit"
            variant="consultancy"
            className="w-full"
            isLoading={status === "sending"}
          >
            Send reset link
          </Button>
        </form>
      )}
      <p className="text-center text-sm text-muted">
        Remembered it?{" "}
        <Link
          to={`${base}/login`}
          className="font-semibold text-indigo hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}

/** Step 2: the email link lands here with ?token=… */
export function ResetPasswordPage() {
  const base = useAuthBase();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token");
  const linkError = params.get("error");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  if (!token || linkError) {
    return (
      <AuthCard
        title="Reset link invalid"
        description="This password reset link is invalid or has expired."
      >
        <Button asChild variant="consultancy" className="w-full">
          <Link to={`${base}/forgot-password`}>Request a new link</Link>
        </Button>
      </AuthCard>
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSaving(true);
    const { error: apiError } = await authClient.resetPassword({
      newPassword: password,
      token: token ?? "",
    });
    setSaving(false);
    if (apiError) {
      setError(
        "This reset link is invalid or has expired. Please request a new one.",
      );
      return;
    }
    navigate(`${base}/login?reset=1`, { replace: true });
  }

  return (
    <AuthCard
      title="Choose a new password"
      description="Your new password must be at least 8 characters. You will be signed out of other devices."
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error ? <Alert variant="error">{error}</Alert> : null}
        <FormField label="New password" htmlFor="reset-pass" required>
          <Input
            id="reset-pass"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <FormField
          label="Confirm new password"
          htmlFor="reset-confirm"
          required
        >
          <Input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </FormField>
        <Button
          type="submit"
          variant="consultancy"
          className="w-full"
          isLoading={saving}
        >
          Save new password
        </Button>
      </form>
    </AuthCard>
  );
}
