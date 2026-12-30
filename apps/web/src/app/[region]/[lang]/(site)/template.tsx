/** Re-mounts on every navigation, so each public page eases in. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="site-page">{children}</div>;
}
