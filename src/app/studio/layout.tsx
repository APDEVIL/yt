import { getSession } from "@/server/better-auth/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  BarChart2,
  Clapperboard,
  LayoutDashboard,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";

const studioNav = [
  { href: "/studio", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/studio/upload", label: "Upload", icon: Upload, exact: true },
];

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col">
      {/* Studio top bar */}
      <div className="sticky top-14 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-12 max-w-7xl items-center gap-1 px-4">
          <Link
            href="/studio"
            className="flex items-center gap-2 font-semibold text-sm mr-6"
          >
            <Clapperboard className="h-4 w-4 text-primary" />
            Studio
          </Link>
          {studioNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  "hover:bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Studio content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}