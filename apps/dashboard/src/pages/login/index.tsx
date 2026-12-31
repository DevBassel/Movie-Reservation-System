import { useLogin, useRefineOptions } from "@refinedev/core";
import { ArrowRight, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import type { Credentials } from "@/api/auth.api";
import { Cinema } from "@/components/Cinema";
import { AuthShell } from "@/components/refine-ui/form/auth-shell";
import { InputPassword } from "@/components/refine-ui/form/input-password";
import { ThemeToggle } from "@/components/refine-ui/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function Login() {
  const { title } = useRefineOptions();
  const { mutate: login, isPending } = useLogin<Credentials>();

  return (
    <main className="relative grid min-h-svh lg:grid-cols-2">
      <div className="absolute top-6 left-6 z-10 flex items-center gap-3 text-lg font-semibold tracking-tight lg:top-14 lg:left-14 lg:text-white [&_svg]:size-9 [&_svg]:p-1.5">
        {title.icon} {title.text}
      </div>
      <div className="absolute top-6 right-6 z-10 lg:top-10 lg:right-10">
        <ThemeToggle />
      </div>
      <div className="relative my-5 ml-5 hidden overflow-hidden rounded-3xl bg-[#050c17] lg:block">
        <Cinema />
      </div>
      <AuthShell>
        <div className="w-full max-w-sm py-16">
          <h1 className="text-4xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-3 text-muted-foreground">Sign in to manage your cinema.</p>
          <form
            className="mt-9 space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              login({ email: String(form.get("email")).trim(), password: String(form.get("password")) });
            }}
          >
            <div className="space-y-2.5">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-4 left-4 size-4 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="you@example.com"
                  required
                  className="h-12 pl-11"
                />
              </div>
            </div>
            <div className="space-y-2.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute top-4 left-4 size-4 text-muted-foreground" />
                <InputPassword
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  minLength={8}
                  maxLength={16}
                  required
                  className="h-12 px-11"
                />
              </div>
            </div>
            <Button type="submit" disabled={isPending} className="mt-2 h-12 w-full text-base font-semibold">
              {isPending ? <>Signing in… <LoaderCircle className="animate-spin" /></> : <>Sign in <ArrowRight /></>}
            </Button>
          </form>
        </div>
      </AuthShell>
    </main>
  );
}
