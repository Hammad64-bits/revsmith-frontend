"use client";
import { useSearchParams } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button as AntdButton } from "antd";
import { useUser } from "@/app/context/UserContext";
import { Skeleton } from "@/components/ui/skeleton";

// Create the skeleton component
const ChatWidgetSkeleton = () => {
  return (
    <div className="flex flex-col overflow-hidden shadow-md rounded-[0.5rem]" 
         style={{ height: '650px', width: '450px' }}>
      {/* Header Skeleton - BLACK like in the image */}
      <div className="p-4 relative" style={{ height: '72px', backgroundColor: '#000000' }}>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-5 w-32" />
        </div>
      </div>
      
      {/* Messages Area Skeleton - Empty white area */}
      <div className="flex-1 p-6" style={{ backgroundColor: '#ffffff' }}>
        {/* Mostly empty to match the image */}
      </div>
      
      {/* Input Area Skeleton */}
      <div className="px-2 py-2" style={{ backgroundColor: '#ffffff' }}>
        <div className="flex gap-2 items-center w-full">
          {/* Attachment button - black background */}
          <Skeleton className="h-10 w-10 rounded-xl" style={{ backgroundColor: '#1f2937' }} />
          {/* Input field */}
          <Skeleton className="flex-1 h-10 rounded-xl" />
          {/* Send button - dark gray background */}
          <Skeleton className="h-10 w-10 rounded-xl" style={{ backgroundColor: '#4b5563' }} />
        </div>
        {/* "powered by revSMITH" skeleton */}
        <div className="mt-2 flex items-center justify-center gap-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
};

const ChatWidget = dynamic(
  () => import("@/components/chat-widget/chat-widget"),
  {
    ssr: false,
  }
);

let fatures = [
  {
    icon: "/Assets/icons/thumbLogo.svg",
    title: "Identity",
    description: "Give your agent a name and voice that feel like you.",
    colorClass: "identity"
  },
  {
    icon: "/Assets/icons/brainLogo.svg",
    title: "Knowledge",
    description: "Add your site or docs — your agent learns from them instantly.",
    colorClass: "knowledge"
  },
  {
    icon: "/Assets/icons/clickLogo.svg",
    title: "Actions",
    description: "Let it take action — answer, book, fetch, or follow up.",
    colorClass: "actions"
  },
  {
    icon: "/Assets/icons/graphicsLogo.svg",
    title: "Colors",
    description: "Match your brand's look and feel.",
    colorClass: "colors"
  },
  {
    icon: "/Assets/icons/channelsLogo.svg",
    title: "Channels",
    description: "Deploy anywhere: Web, WhatsApp, Slack, and more.",
    colorClass: "channels"
  },
];

const Features = () => {
  return (
    <>
      {fatures.map((feature, idx) => (
        <div key={idx} className={`feature-item flex flex-row items-center gap-[21px]`}>
          <div className={`icon-box ${feature.colorClass}`}>
            <Image src={feature.icon} alt={feature.title} width={32} height={34} />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="icon-header">{feature.title}</h3>
            <p className="icon-description">{feature.description}</p>
          </div>
        </div>
      ))}
    </>
  );
};

const ChatContent = () => {
  const { session } = useUser();
  const searchParams = useSearchParams();
  const urlParam = searchParams.get("url") || "example.com";
  const url = urlParam.replace(/^https?:\/\//, "");
  const router = useRouter();
  // Generate UUID that starts with "shopify-agent-"
  const generateShopifyAgentUUID = () => {
    const uuid = uuidv4();
    return `shopify-agent-${uuid}`;
  };

  const widgetUserId = generateShopifyAgentUUID();

  return (
    <div className="p-5 min-h-[calc(100vh-100px)] bg-slate-400min-h-screen w-full flex flex-col items-center justify-center relative auth-bg">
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
      <div className="chat-page-container">
        <div className="min-w-[500px]">

        <ChatWidget
          widgetUserId={widgetUserId}
          shopify_domain={url}
          isShopifyAgent={true}
          agentId={process.env.NEXT_PUBLIC_SHOPIFY_AGENT_ID}
          organizationId={process.env.NEXT_PUBLIC_SHOPIFY_ORG_ID}
          isPreview={true}
          />
          </div>
        <div className="chat-page-content">
          <div className="flex flex-col gap-4">
            <h1 className="demo-header-1">Your Website Just Got Smarter.</h1>
            <span className="chat-demo-subheader">
              This is a preview of your AI agent — built automatically from{" "}
              {url}
            </span>
          </div>
          <div className="flex flex-col gap-[21px]">
            <div className="flex flex-col gap-[21px]">
              <h2 className="demo-header-3">What you can do next</h2>
              <span className="chat-demo-subheader">
                Set up your agent’s voice, knowledge, colors, and channels
                before launch.
              </span>
              <div className="flex flex-col gap-[21px]">
                <Features />
                <AntdButton className="chat-signup-button" onClick={() => router.push(session ? "/dashboard/agents" : "/sign-up")}>
                  Customize your agent
                </AntdButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Chat = () => {
  return (
    <Suspense fallback={<div className="min-w-[500px]"><ChatWidgetSkeleton /></div>}>
        <ChatContent />
    </Suspense>
  
  );
};

export default Chat;
