"use client";

import { DashboardLoadingBar } from "./ui/dashboard-loading-bar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 overflow-auto h-full" style={{scrollbarWidth: "none"}}>
      <DashboardLoadingBar />
      {children}
    </main>
  );
} 