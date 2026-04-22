import type { Metadata } from "next";
import 'antd/dist/reset.css'; // modern AntD 5+ reset
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { PostHogProvider } from "../components/PostHogProvider";
import * as Sentry from '@sentry/nextjs';

const inter = DM_Sans({ subsets: ["latin"] });
const dmSans = DM_Sans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "RevSmith - AI Support Agents",
  description: "Conversations made easy",
  other:{
    ...Sentry.getTraceData()
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${dmSans.className} bg-background`}>
        <PostHogProvider>
          {children}
          <Toaster />
        </PostHogProvider>
      </body>
    </html>
  );
}