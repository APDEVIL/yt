import { ShortsFeed } from "@/components/shorts/shorts-feed";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shorts · VidFlow",
  description: "Watch short videos on VidFlow",
};

export default function ShortsPage() {
  return <ShortsFeed />;
}