"use client";

import Header from "@/components/web-components/Header";
import Footer from "@/components/web-components/Footer";
import { Toaster } from "sonner";

export default function RootDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <div className="flex-1">
        {children}
      </div>
      <Footer />
      <Toaster />
    </div>
  );
} 