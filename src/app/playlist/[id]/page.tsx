import { api, HydrateClient } from "@/trpc/server";
import { getSession } from "@/server/better-auth/server";
import { notFound } from "next/navigation";
import { PlaylistPageClient } from "./_client";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PlaylistPage({ params }: Props) {
  const { id } = await params;
  const session = await getSession();

  const playlist = await api.playlist.byId({ id }).catch(() => null);
  if (!playlist) notFound();

  return (
    <HydrateClient>
      <PlaylistPageClient
        playlist={{
          ...playlist,
          owner: playlist.owner ?? null,
        }}
        session={session}
      />
    </HydrateClient>
  );
}