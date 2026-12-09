/**
 * Class sets for a sidebar that folds into an icon rail. The frame element carries
 * `group/frame`, `data-rail="expanded|collapsed"` (desktop choice) and `data-drawer="open|closed"`
 * (phones). On phones the rail of icons always shows; the menu button widens it into a drawer.
 * Each class is written for one exact case so no two rules fight over the same property.
 */
export const rail = {
  /** On the frame: room for the rail beside the page. */
  frame: "group/frame pl-16 transition-[padding] duration-200 lg:data-[rail=expanded]:pl-72 lg:data-[rail=collapsed]:pl-20 print:pl-0",
  /** On the sidebar itself. */
  aside: "fixed inset-y-0 left-0 z-40 flex w-16 flex-col overflow-x-hidden transition-[width] duration-200 lg:group-data-[rail=expanded]/frame:w-72 lg:group-data-[rail=collapsed]/frame:w-20 max-lg:group-data-[drawer=open]/frame:w-72 max-lg:group-data-[drawer=open]/frame:shadow-card-hover print:hidden",
  /** Text that only fits in the wide sidebar (labels, group names). */
  label: "hidden truncate lg:group-data-[rail=expanded]/frame:inline max-lg:group-data-[drawer=open]/frame:inline",
  block: "hidden lg:group-data-[rail=expanded]/frame:block max-lg:group-data-[drawer=open]/frame:block",
  /** Only in the narrow rail, e.g. a thin line where a group name would be. */
  railOnly: "lg:group-data-[rail=expanded]/frame:hidden max-lg:group-data-[drawer=open]/frame:hidden",
  /** A link row: icon centred in the rail, icon + label from the left when wide. */
  item: "justify-center lg:group-data-[rail=expanded]/frame:justify-start max-lg:group-data-[drawer=open]/frame:justify-start",
  /** Side padding of the scrolling nav. */
  nav: "px-2 lg:group-data-[rail=expanded]/frame:px-4 max-lg:group-data-[drawer=open]/frame:px-4",
  /** Shows only the sun mark of the logo in the rail, the whole logo when wide. */
  logo: "w-7 overflow-hidden lg:group-data-[rail=expanded]/frame:w-auto max-lg:group-data-[drawer=open]/frame:w-auto",
} as const;
