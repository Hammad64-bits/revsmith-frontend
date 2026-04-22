"use client";
import { FormMessage, Message } from "@/components/form-message";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { signUpAction } from "@/app/actions";
import { SocialLoginButtons } from "@/components/social-login-buttons";
import FadeWrapper from "@/components/FadeWrapper";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Input as AntdInput, Button as AntdButton } from "antd";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function SignupPage(props: { searchParams: Promise<Message> }) {
  const searchParams = props.searchParams;
  const message: any = searchParams || {};
  const router = useRouter();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (loading) {
      setLoading(true);
    }
  }, [loading]);
  if ("message" in searchParams) {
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
    const email = formData.get("email") as string;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Invalid email format", {
        description: "Please enter a valid email address.",
      });
      setLoading(false);
      return;
    }
    if (formData.get("password") !== formData.get("confirmPassword")) {
      toast.error("Passwords do not match", {
        description: "Please make sure your passwords match.",
      });
      setLoading(false);
      return;
    }

    await signUpAction(formData);
  };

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
      <FadeWrapper>
        <div className="flex flex-col items-center justify-center gap-6 h-full">
          <h1 className="bigText">Sign up</h1>

          <form className="auth-card-signup" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="full_name" className="auth-input-label">
                Full Name
              </Label>
              <AntdInput
                id="full_name"
                name="full_name"
                placeholder="John Doe"
                required
                className="auth-input"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="email" className="auth-input-label">
                Email
              </Label>
              <AntdInput
                id="email"
                name="email"
                placeholder="you@example.com"
                required
                className="auth-input"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password" className="auth-input-label">
                Password
              </Label>
              <AntdInput.Password
                id="password"
                name="password"
                placeholder="Your password"
                minLength={6}
                required
                className="auth-input"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm_password" className="auth-input-label">
                Confirm Password
              </Label>
              <AntdInput.Password
                id="confirm_password"
                name="confirmPassword"
                placeholder="Confirm your password"
                minLength={6}
                required
                className="auth-input"
              />
            </div>

            <AntdButton
              htmlType="submit"
              disabled={loading}
              loading={loading}
              className="auth-submit-button"
            >
              Continue
            </AntdButton>

            <div className="relative my-3 w-full">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#ffffffe5] px-2 text-muted-foreground">
                  Or
                </span>
              </div>
            </div>
            <SocialLoginButtons redirectTo="/dashboard/agents" />
            <FormMessage message={message} />
          </form>

          <p className="auth-footer-message">
            Already have an account?{" "}
            <Link className="auth-footer-button" href="/sign-in">
              Sign in
            </Link>
          </p>
        </div>
        {/* <SmtpMessage /> */}
      </FadeWrapper>
    </div>
  );
}
