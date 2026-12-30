import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 text-center">
      <p className="text-6xl font-semibold text-brand-text">404</p>
      <p className="text-muted">That page doesn&apos;t exist.</p>
      <Link href="/" className="text-sm font-medium text-brand-text hover:underline">Back to dashboard</Link>
    </div>
  );
}
