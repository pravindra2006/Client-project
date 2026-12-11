import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldAlert } from "lucide-react";
import { loginSchema, type LoginInput } from "@devashish/shared";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from "@/components/ui";
import { fetchAdminOverview } from "@/api/admin";
import { authClient } from "@/lib/auth";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(error.message ?? "Invalid administrator credentials.");
      return;
    }

    try {
      await fetchAdminOverview();
      navigate("/admin");
    } catch {
      await authClient.signOut();
      setServerError(
        "Access denied. This portal is restricted to authorized administrators.",
      );
    }
  }

  return (
    <div className="hero-indigo relative flex min-h-screen items-center justify-center px-4 py-12">
      <div
        className="dot-grid pointer-events-none absolute inset-0 opacity-50"
        aria-hidden="true"
      />
      <Card className="fade-up relative w-full max-w-md overflow-hidden rounded-2xl border-white/10 shadow-2xl shadow-black/30">
        <CardHeader className="space-y-3 border-b border-border-subtle bg-surface pb-5">
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo text-surface">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <Badge variant="soft">Admins only</Badge>
          </div>
          <CardTitle as="h1" className="text-3xl">
            Welcome back
          </CardTitle>
          <CardDescription>
            Sign in to manage website content, enquiries and the consultancy
            platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          {serverError ? <Alert variant="error">{serverError}</Alert> : null}
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Email"
              htmlFor="a-email"
              required
              error={form.formState.errors.email?.message}
            >
              <Input
                id="a-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                hasError={Boolean(form.formState.errors.email)}
                {...form.register("email")}
              />
            </FormField>
            <FormField
              label="Password"
              htmlFor="a-pass"
              required
              error={form.formState.errors.password?.message}
            >
              <Input
                id="a-pass"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                hasError={Boolean(form.formState.errors.password)}
                {...form.register("password")}
              />
            </FormField>
            <Button
              type="submit"
              variant="consultancy"
              size="lg"
              className="w-full"
              isLoading={form.formState.isSubmitting}
            >
              Sign in to Admin
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
