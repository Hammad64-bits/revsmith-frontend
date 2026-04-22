"use client";

import SidebarNav from "@/components/sidebar-nav";
import DashboardLayout from "@/components/dashboard-layout";


export default function RootDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-screen bg-background">
        <div className="flex flex-1 overflow-hidden">
          <SidebarNav />
          <DashboardLayout>{children}</DashboardLayout>
        </div>
    </div>
  );
} 