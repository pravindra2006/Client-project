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
    <div className="min-h-screen bg-ivory px-4 py-12 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2 bg-charcoal text-surface rounded-t-lg">
          <div className="flex items-center justify-between">
            <Badge variant="champagne">Central Admin RBAC</Badge>
            <ShieldAlert
              className="h-4 w-4 text-champagne-soft"
              aria-hidden="true"
            />
          </div>
          <CardTitle className="text-2xl text-surface">
            Administrator Sign In
          </CardTitle>
          <CardDescription className="text-surface/75">
            Restricted access for CMS, B2B CRM, and Consultancy Operations.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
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
                hasError={Boolean(form.formState.errors.password)}
                {...form.register("password")}
              />
            </FormField>
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              isLoading={form.formState.isSubmitting}
            >
              Authenticate to Admin Portal
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
