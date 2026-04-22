"use client";

import { useSearchParams } from "next/navigation";
import ChatWidget from "@/components/chat-widget/chat-widget";
import { Suspense, useEffect } from "react";

// Separate component for handling search params
function WidgetContent() {
  
  const searchParams = useSearchParams();

  // Override body background to be transparent for widget embedding

  useEffect(() => {

    // Store original body styles
    const originalBodyBackground = document.body.style.background;
    const originalBodyBackgroundColor = document.body.style.backgroundColor;
    
    // Set transparent background
    document.body.style.background = 'transparent';
    document.body.style.backgroundColor = 'transparent';
    
    // Also set html background to transparent
    document.documentElement.style.background = 'transparent';
    document.documentElement.style.backgroundColor = 'transparent';
    
    // Cleanup function to restore original styles
    return () => {
      document.body.style.background = originalBodyBackground;
      document.body.style.backgroundColor = originalBodyBackgroundColor;
      document.documentElement.style.background = '';
      document.documentElement.style.backgroundColor = '';
    };
  }, []);

  //Important values for the widget
  const chatbotId = searchParams.get("id") || "";
  const knowledgeBaseId = searchParams.get("knowledgeBaseId") || "";
  const organizationId = searchParams.get("organizationId") || "";

  //Get parent screen dimensions for responsive widget
  const parentScreenWidth = searchParams.get("parentScreenWidth") || "";
  const parentScreenHeight = searchParams.get("parentScreenHeight") || "";
  const parentIsMobile = searchParams.get("parentIsMobile") || "";

  return (
    <div className={`w-full h-full bg-transparent flex items-end ${parentIsMobile === "true" ? 'justify-center' : 'justify-end'} p-8`}>
      <ChatWidget
        agentId={chatbotId}
        knowledgeBaseId={knowledgeBaseId}
        organizationId={organizationId}
        parentScreenWidth={parentScreenWidth}
        parentScreenHeight={parentScreenHeight}
        parentIsMobile={parentIsMobile === "true"}
      />
    </div>
  );
}

// Main page component
export default function WidgetPage() {
  return (
    <Suspense fallback={
      <div className="w-full h-full bg-transparent" />
    }>
      <WidgetContent />
    </Suspense>
  );
}