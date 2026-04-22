// src/components/email-verification.tsx
"use client";

import FadeWrapper  from "@/components/FadeWrapper";
import { Button } from "@/components/ui/button";
import { CheckCircle2, RefreshCw, Mail } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { resendConfirmationAction } from "@/app/actions";

export function EmailVerification({ email }: { email?: string }) {
  const [isPending, startTransition] = useTransition();
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleResend = () => {
    if (!email) {
      setErrorMessage("Email address is required to resend verification.");
      return;
    }

    setErrorMessage("");
    setShowSuccess(false);

    startTransition(async () => {
      const formData = new FormData();
      formData.append("email", email);

      const result = await resendConfirmationAction(formData);

      if (result.success) {
        setShowSuccess(true);
        setErrorMessage("");
      } else {
        setErrorMessage(result.message);
        setShowSuccess(false);
      }
    });
  };

  return (
    <FadeWrapper>
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
        <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 shadow-md">
          <div className="flex flex-col items-center space-y-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">Verification Email Sent</h1>
              <p className="text-muted-foreground">
                We've sent a verification link to{" "}
                <span className="font-medium text-foreground">
                  {email || "your email"}
                </span>
              </p>
            </div>
            
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>Please check your inbox and click the verification link to complete your registration.</p>
              <p>If you don't see the email, check your spam folder.</p>
            </div>

            {/* Success Message */}
            {showSuccess && (
              <div className="w-full p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-center space-x-2 text-green-700">
                  <Mail className="h-4 w-4" />
                  <span className="text-sm font-medium">Verification email sent successfully!</span>
                </div>
                <p className="text-xs text-green-600 mt-1">Please check your inbox and spam folder.</p>
              </div>
            )}

            {/* Error Message */}
            {errorMessage && (
              <div className="w-full p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{errorMessage}</p>
              </div>
            )}
            
            <div className="flex flex-col space-y-3 pt-4 w-full">
              {email && (
                <Button 
                  onClick={handleResend}
                  disabled={isPending}
                  variant="secondary"
                  className="w-full"
                >
                  {isPending && <RefreshCw className="mr-2 h-4 w-4 animate-spin" />}
                  {isPending ? "Sending..." : "Resend verification email"}
                </Button>
              )}
              
              <Button asChild variant="outline" className="w-full">
                <Link href="/sign-in">Return to Sign In</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </FadeWrapper>
  );
}