import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Weblaze EMS - Employee Management System",
  description:
    "Attendance, EOD reports, tasks and weekly analytics for Weblaze teams. Sign in to your Weblaze EMS account.",
};

/**
 * Public landing layout. The `.light` wrapper re-declares the design tokens
 * with light values (same contract as the (auth) group), and the Toaster is
 * themed for that surface because toasts portal to <body>.
 */
export default function InfoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="light min-h-screen bg-white text-foreground">
      {children}
      <Toaster
        theme="light"
        position="top-center"
        style={
          {
            "--normal-bg": "#ffffff",
            "--normal-text": "#0f172a",
            "--normal-border": "#e2e8f0",
            "--border-radius": "0.75rem",
          } as React.CSSProperties
        }
      />
    </div>
  );
}
