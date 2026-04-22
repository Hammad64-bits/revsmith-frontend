"use client";

import { useState, useEffect } from "react";
import { completeInviteSignupAction } from "@/app/actions";
import { Input as AntdInput, Button as AntdButton } from "antd";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useRouter } from "next/navigation";
import { FormMessage, Message } from "@/components/form-message";
import FadeWrapper from "@/components/FadeWrapper";
import Image from "next/image";

export default function InviteSignup(props: {
  searchParams: Promise<Message>;
}) {
  const searchParams = props.searchParams;
  const message: any = searchParams;
  if ("message" in searchParams) {
    return (
      <div className="flex h-screen w-full flex-1 items-center justify-center p-4 sm:max-w-md">
        <FormMessage message={message} />
      </div>
    );
  }

  const [accessToken, setAccessToken] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    // Extract tokens from the URL hash
    if (typeof window !== "undefined") {
      const hash = window.location.hash;

      if (hash.includes("access_token=")) {
        // More robust token extraction using URLSearchParams
        const hashParams = hash.substring(1); // Remove the '#'
        const urlParams = new URLSearchParams(hashParams);
        const accessTok = urlParams.get("access_token");
        const refreshTok = urlParams.get("refresh_token");

        if (accessTok) {
          setAccessToken(accessTok);
          setRefreshToken(refreshTok || "");
        }
      }
    }
  }, []);

  async function handleSubmit(formData: FormData) {
    if (!accessToken) {
      setError("Access token is missing. Please check the invitation link.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      // Add the tokens to the form data
      formData.append("access_token", accessToken);
      if (refreshToken) {
        formData.append("refresh_token", refreshToken);
      }

      const result = await completeInviteSignupAction(formData);

      if (!result.success) {
        setError(result.message);
      }
    } catch (err) {
      console.error("Error during signup:", err);
      setError((err as Error).message || "An error occurred during signup");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center relative auth-bg">
      <div className="absolute top-9 left-10">
        <Image
          src="/Website/squaredLogo.webp"
          alt="RevSmith"
          height={60}
          width={60}
          onClick={() => router.push("/")}
          style={{ cursor: "pointer" }}
        />
      </div>
      <div className="flex flex-col items-center justify-center gap-6 h-full">
        <div className="space-y-2 text-center">
          <h1 className="bigText">Complete Signup</h1>
        </div>
        <FadeWrapper>
          <div className="auth-card-signup-invite">
            <div className="flex flex-col space-y-6">
              <div className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    await handleSubmit(formData);
                  }}
                  className="space-y-6"
                >
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <AntdInput
                      id="full_name"
                      name="full_name"
                      type="text"
                      placeholder="Enter your full name"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <AntdInput.Password
                    id="password"
                    name="password"
                    placeholder="Your password"
                    required
                    className="auth-input"
                  />
                  </div>

                  <AntdButton
                    htmlType="submit"
                    className="auth-submit-button"
                    disabled={isSubmitting}
                    formAction={completeInviteSignupAction as any}
                    loading={isSubmitting}
                  >
                    {isSubmitting ? "Setting up account..." : "Complete Signup"}
                  </AntdButton>
                </form>
              </div>
              <FormMessage message={message} />
            </div>
          </div>
        </FadeWrapper>
        <div className="space-y-2 text-center">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              className="text-primary font-medium hover:underline transition-all"
              href="/sign-in"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
