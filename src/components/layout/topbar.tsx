"use client";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UserAvatar } from "@/components/ui/avatar";
import { SearchBar } from "./search-bar";
import { NotificationBell } from "./notification-bell";
import { useSession } from "@/hooks/use-session";
import { authClient } from "@/server/better-auth/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LogOut,
  Settings,
  Upload,
  User,
  Clapperboard,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function Topbar() {
  const { session } = useSession();
  const router = useRouter();

  const handleSignOut = async () => {
    await authClient.signOut();
    toast.success("Signed out");
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 flex h-14 items-center gap-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 px-4">
      {/* Logo */}
      <Link
        href="/"
        className="flex shrink-0 items-center gap-2 font-bold text-lg tracking-tight"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-black">
          V
        </div>
        <span className="hidden sm:block">VidFlow</span>
      </Link>

      {/* Search — takes remaining space */}
      <div className="flex-1 max-w-xl mx-auto">
        <SearchBar />
      </div>

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />

        {session ? (
          <>
            {/* Upload */}
            <Button variant="ghost" size="icon" asChild aria-label="Upload video">
              <Link href="/studio/upload">
                <Upload className="h-5 w-5" />
              </Link>
            </Button>

            {/* Notifications */}
            <NotificationBell />

            {/* Avatar menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ml-1">
                  <UserAvatar
                    src={session.user.image}
                    name={session.user.name}
                    size="sm"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="font-normal">
                  <p className="font-medium truncate">{session.user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center gap-2">
                    <User className="h-4 w-4" />Your profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/studio" className="flex items-center gap-2">
                    <Clapperboard className="h-4 w-4" />Studio
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleSignOut()}
                  className="text-destructive focus:text-destructive gap-2"
                >
                  <LogOut className="h-4 w-4" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Button asChild size="sm">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        )}
      </div>
    </header>
  );
}