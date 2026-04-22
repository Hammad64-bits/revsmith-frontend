"use client";

import { createClient } from "../../supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icons } from "@/components/ui/icons";
import Image from "next/image";
import { Button as AntdButton } from "antd";

interface SocialLoginButtonsProps {
  redirectTo?: string;
}

export function SocialLoginButtons({
  redirectTo = "/dashboard/agents",
}: SocialLoginButtonsProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState<{ [key: string]: boolean }>({
    google: false,
    github: false,
  });
  const supabase = createClient();

  const handleSocialLogin = async (provider: "google") => {
    try {
      setIsLoading({ ...isLoading, [provider]: true });
      console.log("Using Supabase client");
      
      const { data,error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/supabase/public/callback?next=${redirectTo}`,
        },
      });
      console.log('logging the env variable for dev ',`${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/supabase/public/callback?next=${redirectTo}`)
      console.log("Sign in response:", data, error);
      if (error) {
        throw error;
      }
    } catch (error) {
      console.error(`Error signing in with ${provider}:`, error);
    } finally {
      setIsLoading({ ...isLoading, [provider]: false });
    }
  };

  return (
    <div className="flex flex-col space-y-3">
      <AntdButton
        htmlType="button"
        
        disabled={isLoading.google}
        onClick={() => handleSocialLogin("google")}
        // className="w-full flex items-center justify-center gap-2 rounded-[8px] h-10"
        className="google-button"
      >
        {isLoading.google ? (
          <Icons.spinner className="h-4 w-4 animate-spin" />
        ) : (
          <Image src="https://www.gstatic.com/marketing-cms/assets/images/d5/dc/cfe9ce8b4425b410b49b7f2dd3f3/g.webp=s96-fcrop64=1,00000000ffffffff-rw"
          alt="Google"
          width={20}
          height={20} />
        )}
        Continue with Google
      </AntdButton>

      
    </div>
  );
}