import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface NodeIconProps {
  icon: LucideIcon | string;
  className?: string;
}

/** Black logos, which need inverting to show on a dark background. */
const MONOCHROME_LOGOS = ["/logos/openai.svg"];

/** Decorative: the node's name is always shown next to it. */
export const NodeIcon = ({ icon: Icon, className }: NodeIconProps) =>
  typeof Icon === "string" ? (
    <Image
      src={Icon}
      alt=""
      width={20}
      height={20}
      className={cn(
        "size-5 object-contain",
        MONOCHROME_LOGOS.includes(Icon) && "dark:invert",
        className,
      )}
    />
  ) : (
    <Icon className={cn("size-5 text-muted-foreground", className)} />
  );
