"use client";

import { authClient } from "@/server/better-auth/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function useSession() {
  const { data: session, isPending, error } = authClient.useSession();
  return { session, isPending, error };
}

export function useRequireAuth(redirectTo = "/sign-in") {
  const { session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !session) {
      router.push(redirectTo);
    }
  }, [session, isPending, router, redirectTo]);

  return { session, isPending };
}