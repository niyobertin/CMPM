import { Children, isValidElement } from "react";
import { cn } from "@/lib/cn";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

const columns = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
} as const;

type CardGridProps = { children: React.ReactNode; cols?: keyof typeof columns; className?: string };

/** Responsive grid whose cards reveal one after another on scroll. */
export function CardGrid({ children, cols = 3, className }: CardGridProps) {
  return (
    <Stagger className={cn("grid gap-6", columns[cols], className)}>
      {Children.map(children, (child, index) => (
        <StaggerItem key={(isValidElement(child) && child.key) || index}>{child}</StaggerItem>
      ))}
    </Stagger>
  );
}
