"use client";

import { timeAgo } from "@/server/lib/utils";
import { useEffect, useState } from "react";

interface Props {
  date: Date | string;
  className?: string;
}

export function TimeAgo({ date, className }: Props) {
  const [label, setLabel] = useState(() => timeAgo(date));

  // Refresh every 60 seconds so "just now" → "1 minute ago" automatically
  useEffect(() => {
    const interval = setInterval(() => setLabel(timeAgo(date)), 60_000);
    return () => clearInterval(interval);
  }, [date]);

  return (
    <time
      dateTime={new Date(date).toISOString()}
      className={className}
      title={new Date(date).toLocaleString()}
    >
      {label}
    </time>
  );
}