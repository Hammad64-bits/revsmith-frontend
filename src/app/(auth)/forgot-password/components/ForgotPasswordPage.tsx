"use client";
import { FormMessage, Message } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input as AntdInput, Button as AntdButton } from "antd";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions";
import Image from "next/image";
import { useRouter } from "next/navigation";
import FadeWrapper from "@/components/FadeWrapper";
import { useState } from "react";
export default function ForgotPassword(props: {
  searchParams: Promise<Message>;
}) {
  const router = useRouter();
  const searchParams = props.searchParams;
  const message: any = searchParams;
  const [loading, setLoading] = useState(false);
  if ("message" in searchParams) {
    return (
      <div className="flex h-screen w-full flex-1 items-center justify-center p-4 sm:max-w-md">
        <FormMessage message={message} />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await forgotPasswordAction(formData);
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
        <div className="flex flex-col items-center justify-center gap-6">
        <div className="space-y-2 text-center">
              <h1 className="bigText">Reset Password</h1>
            </div>
        <div className="auth-card-forgot-password">

          <form className="flex flex-col space-y-6">
            

            <div className="space-y-4">
              <div className="space-y-2">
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
            </div>

            <AntdButton
              htmlType="submit"
              disabled={loading}
              loading={loading}
              className="auth-submit-button"
            >
              Reset Password
            </AntdButton>

             <FormMessage message={message} />
          </form>
        </div>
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
    
    </FadeWrapper>
    </div>
  );
}
