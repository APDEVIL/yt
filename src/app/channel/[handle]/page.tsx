import { api, HydrateClient } from "@/trpc/server";
import { getSession } from "@/server/better-auth/server";
import { notFound } from "next/navigation";
import { ChannelPageClient } from "./_client";

interface Props {
  params: Promise<{ handle: string }>;
}

export default async function ChannelPage({ params }: Props) {
  const { handle } = await params;
  const session = await getSession();

  const profile = await api.user.channel({ handle }).catch(() => null);
  if (!profile) notFound();

  void api.video.byChannel({ userId: profile.userId, limit: 20, type: "long" });

  return (
    <HydrateClient>
      <ChannelPageClient
        profile={profile}
        isOwner={session?.user.id === profile.userId}
      />
    </HydrateClient>
  );
}