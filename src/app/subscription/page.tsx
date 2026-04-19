import { getSession } from "@/server/better-auth/server";
import { HydrateClient, api } from "@/trpc/server";
import { redirect } from "next/navigation";
import { SubscriptionFeedClient } from "./_client";

export default async function SubscriptionsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  void api.video.subscriptionFeed.prefetchInfinite({ limit: 20 });
  void api.subscription.mine({ limit: 50 });

  return (
    <HydrateClient>
      <SubscriptionFeedClient />
    </HydrateClient>
  );
}