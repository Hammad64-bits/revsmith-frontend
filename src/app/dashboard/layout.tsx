"use client";

import { AppWrapper } from "@/components/app-wrapper";
import DashboardLayout from "@/components/dashboard-layout";
import DashboardNavbar from "@/components/dashboard-navbar";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";


export default function RootDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAgentPage = pathname.includes('/dashboard/agents/') && pathname.split('/').length > 3;

  return (
    <AppWrapper>
      <div className="flex flex-col h-screen bg-background">
        {!isAgentPage && <DashboardNavbar />}
        <div className="flex flex-1 overflow-hidden">
          <DashboardLayout>
            {children}
          </DashboardLayout>
        </div>
        <Toaster />
      </div>
    </AppWrapper>
  );
} 