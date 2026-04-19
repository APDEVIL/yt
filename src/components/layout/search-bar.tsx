"use client";

import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/trpc/react";
import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function SearchBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  const { data: suggestions } = api.search.suggestions.useQuery(
    { query: debouncedQuery },
    { enabled: debouncedQuery.length >= 2 && focused },
  );

  const hasSuggestions =
    focused &&
    debouncedQuery.length >= 2 &&
    ((suggestions?.videos?.length ?? 0) > 0 ||
      (suggestions?.channels?.length ?? 0) > 0);

  const submit = (q: string) => {
    if (!q.trim()) return;
    setFocused(false);
    inputRef.current?.blur();
    router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onKeyDown={(e) => e.key === "Enter" && submit(query)}
          placeholder="Search videos, channels..."
          className="pl-9 pr-9 h-9 rounded-full bg-muted/50 border-muted focus-visible:bg-background"
          aria-label="Search"
          aria-expanded={hasSuggestions}
          role="combobox"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); inputRef.current?.focus(); }}
            className="absolute right-3 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {hasSuggestions && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl border bg-popover shadow-lg overflow-hidden">
          {suggestions?.videos && suggestions.videos.length > 0 && (
            <div>
              {suggestions.videos.map((title, i) => (
                <button
                  key={i}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                  onClick={() => { setQuery(title); submit(title); }}
                >
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{title}</span>
                </button>
              ))}
            </div>
          )}

          {suggestions?.channels && suggestions.channels.length > 0 && (
            <div className={cn(suggestions?.videos?.length && "border-t")}>
              {suggestions.channels.map((ch, i) => (
                <button
                  key={i}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors text-left"
                  onClick={() => router.push(`/channel/${ch.handle}`)}
                >
                  <span className="text-xs text-muted-foreground shrink-0">Channel</span>
                  <span className="truncate font-medium">{ch.displayName ?? ch.handle}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}