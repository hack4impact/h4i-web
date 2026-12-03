"use client";

import { HOME_PATH } from "@/lib/home";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/Button";
import {
  Form,
  FormField,
  FormLabel,
  FormInput,
  FormError,
} from "@/components/ui/Form";

export default function SignInForm({
  callbackUrl = HOME_PATH,
  initialError = null,
}: {
  callbackUrl?: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [isPending, setIsPending] = useState(false);
  const [mode, setMode] = useState<"password" | "magic">("password");
  // Set once a link has been requested; switches the card to a confirmation.
  const [sentTo, setSentTo] = useState<string | null>(null);

  function switchMode(next: "password" | "magic") {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    if (mode === "magic") {
      return handleMagicLink(e);
    }

    e.preventDefault();
    setError(null);
    setIsPending(true);

    const formData = new FormData(e.currentTarget);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      // fetch only rejects on network failure. A 401 arrives here as a
      // perfectly resolved promise, so the status must be checked by hand --
      // wrapping this in try/catch alone would treat a failed login as success.
      if (!response.ok) {
        setError("Invalid email or password.");
        setIsPending(false);
        return;
      }

      // The session cookie is set by the response. refresh() re-renders the
      // server components, which still have the signed-out state cached.
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsPending(false);
    }
  }

  async function handleMagicLink(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const email = String(new FormData(e.currentTarget).get("email") ?? "");

    try {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        setError("Could not send the link. Please try again.");
        setIsPending(false);
        return;
      }

      // The route deliberately answers the same way whether or not the address
      // has an account, so this screen cannot be used to discover who is
      // registered. Show the confirmation either way.
      setSentTo(email);
    } catch {
      setError("Could not reach the server. Please try again.");
    }

    setIsPending(false);
  }

  if (sentTo) {
    return (
      <AuthCard>
        <h1 className="font-display text-x-navy mb-12 text-[36px] leading-[1.1] font-[700] italic">
          Check your email
        </h1>
        <p className="text-x-ink mb-20 text-[14px] leading-[20px]">
          If an account exists for <strong>{sentTo}</strong>, a sign-in link is
          on its way. The link expires in 15 minutes and can only be used once.
        </p>
        <Button
          variant="x-outline"
          type="button"
          className="h-41 w-full"
          onClick={() => {
            setSentTo(null);
            switchMode("password");
          }}
        >
          Back to sign in
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h1 className="font-display text-x-navy text-[40px] leading-[1.1] font-[700] italic">
        Sign in
      </h1>
      <p className="text-x-ink mt-6 mb-24 text-[14px]">
        to the Hack4Impact volunteer platform
      </p>

      <Form onSubmit={handleSubmit} noValidate>
        <FormField
          name="email"
          validate={(v) => {
            if (!v) return "Email is required.";
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v as string))
              return "Enter a valid email address.";
            return null;
          }}
        >
          <FormLabel>Email</FormLabel>
          <FormInput
            type="email"
            name="email"
            placeholder="you@email.com"
            autoComplete="email"
            disabled={isPending}
          />
          <FormError />
        </FormField>

        {mode === "password" && (
          <FormField
            name="password"
            validate={(v) => (!v ? "Password is required." : null)}
          >
            <FormLabel>Password</FormLabel>
            <div className="relative">
              <FormInput
                type={showPassword ? "text" : "password"}
                name="password"
                className="pr-44"
                autoComplete="current-password"
                disabled={isPending}
              />
              <Button
                variant="ghost"
                size="xs"
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-6 -translate-y-1/2"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </Button>
            </div>
            <FormError />
          </FormField>
        )}

        {error && (
          <p role="alert" className="text-red text-[13px]">
            {error}
          </p>
        )}

        <Button
          variant="brand"
          type="submit"
          className="h-41 w-full"
          disabled={isPending}
        >
          {isPending
            ? mode === "magic"
              ? "Sending…"
              : "Signing in…"
            : mode === "magic"
              ? "Email me a sign-in link"
              : "Sign In"}
        </Button>

        <Button
          variant="ghost"
          type="button"
          className="text-x-navy h-36 w-full"
          disabled={isPending}
          onClick={() => switchMode(mode === "magic" ? "password" : "magic")}
        >
          {mode === "magic"
            ? "Use a password instead"
            : "Email me a sign-in link instead"}
        </Button>
      </Form>
    </AuthCard>
  );
}

// The sign-in card: wordmark on top, white card in the Exchange's style.
function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[440px]">
      <div className="mb-20 flex justify-center">
        <Logo href="/sign-in" />
      </div>
      <div className="x-form border-x-line bg-x-card text-x-ink rounded-[7px] border p-28 shadow-[0_8px_24px_rgba(35,74,118,0.08)] sm:p-32">
        {children}
      </div>
    </div>
  );
}
