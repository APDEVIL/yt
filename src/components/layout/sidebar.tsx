"use client";

import { cn } from "@/lib/utils";
import { useSession } from "@/hooks/use-session";
import {
  Clapperboard,
  Compass,
  Flame,
  History,
  Home,
  Library,
  ListVideo,
  PlaySquare,
  ThumbsUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

// ── Sidebar collapse context ──────────────────────────────────────────────────
const SidebarCtx = createContext<{
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}>({ collapsed: false, setCollapsed: () => void 0 });

export function useSidebar() {
  return useContext(SidebarCtx);
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <SidebarCtx.Provider value={{ collapsed, setCollapsed }}>
      {children}
    </SidebarCtx.Provider>
  );
}

// ── Nav items ─────────────────────────────────────────────────────────────────
const mainNav = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shorts", label: "Shorts", icon: PlaySquare },
  { href: "/subscriptions", label: "Subscriptions", icon: Users },
];

const libraryNav = [
  { href: "/library", label: "Library", icon: Library },
  { href: "/library?tab=history", label: "History", icon: History },
  { href: "/library?tab=playlists", label: "Playlists", icon: ListVideo },
  { href: "/library?tab=liked", label: "Liked videos", icon: ThumbsUp },
];

const exploreNav = [
  { href: "/trending", label: "Trending", icon: Flame },
  { href: "/search", label: "Explore", icon: Compass },
];

// ── Sidebar component ─────────────────────────────────────────────────────────
export function Sidebar() {
  const { collapsed } = useSidebar();
  const { session } = useSession();
  const pathname = usePathname();

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "sticky top-14 h-[calc(100vh-3.5rem)] shrink-0 overflow-y-auto overflow-x-hidden border-r bg-background transition-all duration-200 hidden md:flex flex-col",
          collapsed ? "w-[70px]" : "w-56",
        )}
      >
        <nav className="flex flex-col gap-0.5 p-2 flex-1">
          {mainNav.map((item) => (
            <NavItem key={item.href} item={item} active={pathname === item.href} collapsed={collapsed} />
          ))}

          <Separator className="my-2" />

          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Library
            </p>
          )}
          {session ? (
            libraryNav.map((item) => (
              <NavItem key={item.href} item={item} active={pathname.startsWith(item.href.split("?")[0]!)} collapsed={collapsed} />
            ))
          ) : (
            !collapsed && (
              <p className="px-3 py-2 text-xs text-muted-foreground">
                <Link href="/sign-in" className="underline underline-offset-2 hover:text-foreground">
                  Sign in
                </Link>{" "}
                to see your library
              </p>
            )
          )}

          <Separator className="my-2" />

          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Explore
            </p>
          )}
          {exploreNav.map((item) => (
            <NavItem key={item.href} item={item} active={pathname === item.href} collapsed={collapsed} />
          ))}

          {session && (
            <>
              <Separator className="my-2" />
              <NavItem
                item={{ href: "/studio", label: "Studio", icon: Clapperboard }}
                active={pathname.startsWith("/studio")}
                collapsed={collapsed}
              />
            </>
          )}
        </nav>
      </aside>
    </TooltipProvider>
  );
}

// ── Single nav item ───────────────────────────────────────────────────────────
function NavItem({
  item,
  active,
  collapsed,
}: {
  item: { href: string; label: string; icon: React.ElementType };
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = item.icon;

  const inner = (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        "hover:bg-muted hover:text-foreground",
        active
          ? "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary"
          : "text-muted-foreground",
        collapsed && "justify-center px-2",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{inner}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return inner;
}