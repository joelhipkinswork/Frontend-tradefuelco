/** Pages opened from a link, without the dashboard around them. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto min-h-dvh max-w-xl px-4 py-8">{children}</div>;
}
