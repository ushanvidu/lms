"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { signInFormSchema, signUpSchema, type SignUpInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

type Mode = "sign-in" | "sign-up";

/** Sign in / create account (email + password, Google when configured). */
export function AuthForm({ mode, googleEnabled }: { mode: Mode; googleEnabled: boolean }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const signUp = mode === "sign-up";
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUp ? signUpSchema : signInFormSchema),
    defaultValues: { name: "", email: "", password: "" },
    mode: "onTouched",
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setProblem(null);
    startTransition(async () => {
      const result = signUp ? await authClient.signUp.email({ email: values.email, password: values.password, name: values.name }) : await authClient.signIn.email({ email: values.email, password: values.password });
      if (result.error) {
        setProblem(signUp ? (result.error.message ?? "Something went wrong. Please try again.") : "That email and password don't match an account.");
        return;
      }
      router.replace("/");
      router.refresh();
    });
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{signUp ? "Create your account" : "Sign in"}</CardTitle>
        <CardDescription>{signUp ? "Then build your tuition site in about five minutes." : "Welcome back."}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {signUp ? <Field id="name" label="Your name" error={errors.name?.message} input={<Input id="name" autoComplete="name" aria-invalid={Boolean(errors.name)} {...form.register("name")} />} /> : null}
          <Field id="email" label="Email" error={errors.email?.message} input={<Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={Boolean(errors.email)} {...form.register("email")} />} />
          <Field
            id="password"
            label="Password"
            hint={signUp ? "At least 10 characters." : undefined}
            error={errors.password?.message}
            input={<Input id="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} aria-invalid={Boolean(errors.password)} {...form.register("password")} />}
          />
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {signUp ? "Create account" : "Sign in"}
          </Button>
        </form>
        {googleEnabled ? (
          <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={() => startTransition(async () => void (await authClient.signIn.social({ provider: "google", callbackURL: "/" })))}>
            Continue with Google
          </Button>
        ) : null}
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {signUp ? (
          <span>
            Already have an account?{" "}
            <Link href="/sign-in" className="text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </span>
        ) : (
          <span>
            New here?{" "}
            <Link href="/sign-up" className="text-foreground underline underline-offset-4">
              Create an account
            </Link>
          </span>
        )}
      </CardFooter>
    </Card>
  );
}

function Field({ id, label, hint, error, input }: { id: string; label: string; hint?: string; error?: string; input: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {input}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
