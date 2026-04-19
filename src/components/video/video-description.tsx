"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface Props {
  description?: string | null;
  tags?: string[] | null;
}

export function VideoDescription({ description, tags }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!description && (!tags || tags.length === 0)) return null;

  return (
    <div className="rounded-xl bg-muted/50 p-3.5">
      {description && (
        <div
          className={cn(
            "text-sm leading-relaxed whitespace-pre-wrap text-foreground/90",
            !expanded && "line-clamp-3",
          )}
        >
          {description}
        </div>
      )}

      {tags && tags.length > 0 && (
        <div className={cn("flex flex-wrap gap-1.5 mt-2.5", !expanded && description && "hidden")}>
          {tags.map((tag) => (
            <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}&type=video`}>
              <Badge variant="secondary" className="text-xs cursor-pointer hover:bg-secondary/80 transition-colors">
                #{tag}
              </Badge>
            </Link>
          ))}
        </div>
      )}

      {(description?.length ?? 0) > 150 && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1.5 h-auto px-0 py-0 text-xs font-medium hover:bg-transparent hover:underline"
          onClick={() => setExpanded((p) => !p)}
        >
          {expanded ? (
            <><ChevronUp className="mr-1 h-3.5 w-3.5" />Show less</>
          ) : (
            <><ChevronDown className="mr-1 h-3.5 w-3.5" />Show more</>
          )}
        </Button>
      )}
    </div>
  );
}