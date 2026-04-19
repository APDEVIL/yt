import { getSession } from "@/server/better-auth/server";
import { HydrateClient, api } from "@/trpc/server";
import { notFound } from "next/navigation";
import { WatchPageClient } from "./_client";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const session = await getSession();

  const video = await api.video.byId({ id }).catch(() => null);
  if (!video) notFound();

  // Prefetch recommended videos from same channel
  void api.video.byChannel({
    userId: video.userId,
    limit: 10,
    type: "long",
  });

  // Prefetch watch progress if logged in
  if (session) {
    void api.user.me();
  }

  return (
    <HydrateClient>
      <WatchPageClient
        video={{
          ...video,
          channel: video.channel ?? null,
        }}
        session={session}
      />
    </HydrateClient>
  );
}