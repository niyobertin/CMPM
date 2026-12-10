"use client";

import { Children, useState } from "react";
import { Button } from "@/components/ui/button";
import { CardGrid } from "@/components/ui/card-grid";

type ShowMoreGridProps = {
  children: React.ReactNode;
  /** Cards shown at first, and how many each click adds. */
  step?: number;
  moreLabel: string;
  cols?: 2 | 3 | 4;
};

/** A card grid that starts with one row and reveals the rest behind a "Read more" button. */
export function ShowMoreGrid({ children, step = 3, moreLabel, cols = 3 }: ShowMoreGridProps) {
  const items = Children.toArray(children);
  const [visible, setVisible] = useState(step);
  const hasMore = visible < items.length;

  return (
    <div>
      <CardGrid key={visible} cols={cols}>
        {items.slice(0, visible)}
      </CardGrid>
      {hasMore && (
        <div className="mt-10 flex justify-center">
          <Button variant="outline" onClick={() => setVisible((count) => count + step)}>
            {moreLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
