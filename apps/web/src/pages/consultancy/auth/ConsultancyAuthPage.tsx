import * as React from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, Lock } from "lucide-react";
import {
  loginSchema,
  registerSchema,
  sanitizeRedirectPath,
  type LoginInput,
  type RegisterInput,
} from "@devashish/shared";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from "@/components/ui";
import { authClient, getAuthPaths, isAdminRole } from "@/lib/auth";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

export function ConsultancyAuthPage({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isConsultancy = location.pathname.startsWith("/consultancy");
  const authPaths = getAuthPaths(isConsultancy);
  const rawNext = searchParams.get("next");
  const safeNext = sanitizeRedirectPath(
    rawNext,
    mode === "register" ? "/consultancy/packages" : authPaths.defaultRedirect,
  );
  const nextQuery = rawNext ? `?next=${encodeURIComponent(safeNext)}` : "";
  const [serverError, setServerError] = React.useState<string | null>(null);
  const googleCallbackUrl = React.useMemo(
    () =>
      typeof window === "undefined"
        ? safeNext
        : `${window.location.origin}${safeNext}`,
    [safeNext],
  );

  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      companyName: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onLogin(values: LoginInput) {
    setServerError(null);
    const { data, error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(error.message ?? "Sign in failed.");
      return;
    }
    const role = (data?.user as { role?: string } | undefined)?.role;
    if (!rawNext && isAdminRole(role)) {
      navigate("/admin");
      return;
    }
    navigate(safeNext);
  }

  async function onRegister(values: RegisterInput) {
    setServerError(null);
    const res = await authClient.signUp.email({
      email: values.email,
      password: values.password,
      name: values.fullName,
      phone: values.phone,
      companyName: values.companyName || undefined,
    } as Parameters<typeof authClient.signUp.email>[0]);

    if (res.error) {
      setServerError(res.error.message ?? "Registration failed.");
      return;
    }
    navigate(safeNext);
  }

  return (
    <div className="min-h-[calc(100vh-var(--header-height))] bg-ivory px-4 py-12 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3 border-b border-border-subtle bg-champagne-soft/40">
          <div className="flex items-center justify-between">
            <Badge variant="indigo">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              B2B Partner Account
            </Badge>
            <Badge variant="outline">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Secure Access
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-md bg-surface/80 p-1 border border-border-subtle">
            <Link
              to={`${authPaths.login}${nextQuery}`}
              className={`rounded px-3 py-1.5 text-center text-xs font-semibold transition-colors ${
                mode === "login"
                  ? "bg-charcoal text-surface"
                  : "text-muted hover:text-charcoal"
              }`}
            >
              Sign In
            </Link>
            <Link
              to={`${authPaths.register}${nextQuery}`}
              className={`rounded px-3 py-1.5 text-center text-xs font-semibold transition-colors ${
                mode === "register"
                  ? "bg-charcoal text-surface"
                  : "text-muted hover:text-charcoal"
              }`}
            >
              Create Account (Sign Up)
            </Link>
          </div>
          <CardTitle className="text-2xl">
            {mode === "login"
              ? "B2B Partner Sign In"
              : "Create B2B Partner Account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Sign in with your business or administrator credentials to access your account and vendor directory."
              : "Register your business account to unlock city-wise verified vendor directories and B2B consultancy."}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 space-y-4">
          {serverError ? <Alert variant="error">{serverError}</Alert> : null}

          <div className="space-y-3">
            <GoogleSignInButton
              callbackURL={googleCallbackUrl}
              label={
                mode === "login" ? "Sign in with Google" : "Sign up with Google"
              }
              onError={setServerError}
            />
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-border-subtle" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                or use email
              </span>
              <span className="h-px flex-1 bg-border-subtle" />
            </div>
          </div>

          {mode === "login" ? (
            <form
              onSubmit={loginForm.handleSubmit(onLogin)}
              className="space-y-4"
              noValidate
            >
              <FormField
                label="Email"
                htmlFor="c-login-email"
                required
                error={loginForm.formState.errors.email?.message}
              >
                <Input
                  id="c-login-email"
                  type="email"
                  hasError={Boolean(loginForm.formState.errors.email)}
                  {...loginForm.register("email")}
                />
              </FormField>
              <FormField
                label="Password"
                htmlFor="c-login-pass"
                required
                error={loginForm.formState.errors.password?.message}
              >
                <Input
                  id="c-login-pass"
                  type="password"
                  hasError={Boolean(loginForm.formState.errors.password)}
                  {...loginForm.register("password")}
                />
              </FormField>
              <Button
                type="submit"
                variant="consultancy"
                className="w-full"
                isLoading={loginForm.formState.isSubmitting}
              >
                Sign In
              </Button>
            </form>
          ) : (
            <form
              onSubmit={registerForm.handleSubmit(onRegister)}
              className="space-y-4"
              noValidate
            >
              <FormField
                label="Full Name"
                htmlFor="c-reg-name"
                required
                error={registerForm.formState.errors.fullName?.message}
              >
                <Input
                  id="c-reg-name"
                  hasError={Boolean(registerForm.formState.errors.fullName)}
                  {...registerForm.register("fullName")}
                />
              </FormField>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  label="Email"
                  htmlFor="c-reg-email"
                  required
                  error={registerForm.formState.errors.email?.message}
                >
                  <Input
                    id="c-reg-email"
                    type="email"
                    hasError={Boolean(registerForm.formState.errors.email)}
                    {...registerForm.register("email")}
                  />
                </FormField>
                <FormField
                  label="Phone"
                  htmlFor="c-reg-phone"
                  required
                  error={registerForm.formState.errors.phone?.message}
                >
                  <Input
                    id="c-reg-phone"
                    type="tel"
                    hasError={Boolean(registerForm.formState.errors.phone)}
                    {...registerForm.register("phone")}
                  />
                </FormField>
              </div>
              <FormField
                label="Venture Name (Optional)"
                htmlFor="c-reg-company"
              >
                <Input
                  id="c-reg-company"
                  {...registerForm.register("companyName")}
                />
              </FormField>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  label="Password"
                  htmlFor="c-reg-pass"
                  required
                  error={registerForm.formState.errors.password?.message}
                >
                  <Input
                    id="c-reg-pass"
                    type="password"
                    hasError={Boolean(registerForm.formState.errors.password)}
                    {...registerForm.register("password")}
                  />
                </FormField>
                <FormField
                  label="Confirm"
                  htmlFor="c-reg-conf"
                  required
                  error={registerForm.formState.errors.confirmPassword?.message}
                >
                  <Input
                    id="c-reg-conf"
                    type="password"
                    hasError={Boolean(
                      registerForm.formState.errors.confirmPassword,
                    )}
                    {...registerForm.register("confirmPassword")}
                  />
                </FormField>
              </div>
              <Button
                type="submit"
                variant="consultancy"
                className="w-full"
                isLoading={registerForm.formState.isSubmitting}
              >
                Create Business Account
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="border-t border-border-subtle pt-4 justify-center text-xs text-muted">
          {mode === "login" ? (
            <Link
              to={`${authPaths.register}?next=${encodeURIComponent(safeNext)}`}
              className="font-semibold text-indigo hover:underline"
            >
              New B2B partner? Create Business Account
            </Link>
          ) : (
            <Link
              to={`${authPaths.login}?next=${encodeURIComponent(safeNext)}`}
              className="font-semibold text-indigo hover:underline"
            >
              Already registered? Sign In
            </Link>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
