import { Toaster } from "sonner";
import { ThemeProvider } from "next-themes";
import { TRPCReactProvider } from "@/trpc/react";
import { Sidebar, SidebarProvider } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { geistSans, geistMono } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "VidFlow",
    template: "%s · VidFlow",
  },
  description: "A modern video streaming platform",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(geistSans.variable, geistMono.variable)}
    >
      <body className="min-h-screen bg-background font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TRPCReactProvider>
            <SidebarProvider>
              {/* Fixed topbar */}
              <Topbar />

              {/* Below topbar — sidebar + main */}
              <div className="flex">
                <Sidebar />

                {/* Main content — grows to fill remaining width */}
                <main className="flex-1 min-w-0">
                  {children}
                </main>
              </div>
            </SidebarProvider>
          </TRPCReactProvider>

          {/* Sonner toasts */}
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              duration: 4000,
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}