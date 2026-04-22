"use client";
import { useState, useEffect } from "react";
import UrlInput from "@/app/shopify-agent/components/demo/UrlInput";
import Image from "next/image";
import { useRouter } from "next/navigation";
import FadeWrapper from "@/components/FadeWrapper";

export const ShopifyAgentPage = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsLoaded(true);
  }, []);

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
        <div className="flex items-center justify-center gap-6 h-full">
          <div>
            <div style={{ width: "545px" }} className="flex flex-col gap-12">
              <div>
                <h1 className="demo-header">
                  Turn your Shopify store into a Shopping AI Agent
                </h1>
              </div>
              <div className="w-[335px]">
                <span
                  style={{
                    fontWeight: 500,
                    fontStyle: "Medium",
                    fontSize: "16px",
                    color: "#242424",

                    lineHeight: "24px",
                    letterSpacing: "0%",
                  }}
                >
                  Paste a link to your Shopify Store:
                </span>
                <UrlInput />
              </div>
            </div>
          </div>
          <div className="demo-card">
            <div className="relative h-fit w-fit">

            <Image
              src="/Assets/DemoImage.png"
              alt="Shopify Agent Demo"
              className="relative"
              width={545}
              height={545}
              />
                <Image src="/shopify/shopify-text.svg" className=" absolute top-[195.08px] left-[67.33px] z-10"
                style={{ width: "138.42px", height: "43.49px" }}
                alt="shopify" width={10} height={10} />
            
              </div>
            
            <h1 className="demo-header-2">
              Your website, reimagined as an AI Agent
            </h1>
          </div>
        </div>
      </FadeWrapper>
    </div>
  );
};
