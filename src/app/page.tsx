import { HydrateClient, api } from "@/trpc/server";
import { HomeFeedClient } from "./_client";

export default async function HomePage() {
  void api.video.feed.prefetchInfinite({ limit: 20 });
  void api.video.trending.prefetch({ limit: 8, type: "long" });

  return (
    <HydrateClient>
      <HomeFeedClient />
    </HydrateClient>
  );
}