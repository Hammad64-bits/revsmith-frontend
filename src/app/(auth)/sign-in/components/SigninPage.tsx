"use client";
import { useState } from "react";
import { signInAction } from "@/app/actions";
import { FormMessage, Message } from "@/components/form-message";
import { EmailVerification } from "@/components/email-varification";
import { SocialLoginButtons } from "@/components/social-login-buttons";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import FadeWrapper from "@/components/FadeWrapper";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Input as AntdInput,Button as AntdButton } from "antd";

export default function SignInPage(props: { searchParams: Promise<Message> }) {
  const searchParams = props.searchParams;
  const message: any = searchParams;
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  if ("success" in message && message.success.includes("verification")) {
    const emailMatch = message.success.match(
      /sent to ([^\s.]+@[^\s.]+\.[^\s.]+)/
    );
    const email = emailMatch ? emailMatch[1] : undefined;

    return <EmailVerification email={email} />;
  }

  if ("message" in message) {
    return (
      <div className="flex h-screen w-full flex-1 items-center justify-center p-4 sm:max-w-md">
        <FormMessage message={message} />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    await signInAction(formData);
  };

  return (
    <div className="flex flex-col items-center justify-center relative auth-bg">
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

      <FadeWrapper>
        <div className="flex flex-col items-center justify-center gap-6">
          <h1 className="bigText">Sign in</h1>
            <form className=" auth-card" onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email" className="auth-input-label">
                    Email
                  </Label>
                  <AntdInput
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    className="auth-input"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="auth-input-label">
                      Password
                    </Label>
                  </div>
                  <AntdInput.Password
                    id="password"
                    name="password"
                    placeholder="Your password"
                    required
                    className="auth-input"
                  />
                  <Link
                    className="auth-forgot-password"
                    href="/forgot-password"
                  >
                    Forgot Password?
                  </Link>
                </div>
              </div>
              <AntdButton 
              className="auth-submit-button" 
              htmlType="submit"
              disabled={loading}
              loading={loading}
              >
                {loading ? "Signing in..." : "Continue"}
              </AntdButton>

              <div className="relative my-3 w-full">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#ffffffe5] px-2 text-muted-foreground">Or</span>
                </div>
              </div>
              <SocialLoginButtons redirectTo="/dashboard/agents" />
              <FormMessage message={message} />
            </form>
          <div className="space-y-2 text-center">
            <p className="auth-footer-message">
              Don't have an account?{" "}
              <Link
                className="auth-footer-button"
                href="/sign-up"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </FadeWrapper>
    </div>
  );
}
