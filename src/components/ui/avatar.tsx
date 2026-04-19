import {
  Root as ShadAvatar,
  Fallback as AvatarFallback,
  Image as AvatarImage,
} from "@radix-ui/react-avatar";
import { cn } from "@/lib/utils";

interface Props {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
};

function getInitials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function UserAvatar({ src, name, size = "md", className }: Props) {
  return (
    <ShadAvatar className={cn(sizes[size], className)}>
      <AvatarImage src={src ?? undefined} alt={name ?? "User"} />
      <AvatarFallback className="bg-muted font-medium">
        {getInitials(name)}
      </AvatarFallback>
    </ShadAvatar>
  );
}

export { AvatarFallback, AvatarImage };
