import { AuthBoundary } from "@/components/providers/AuthBoundary";

// Per-request CSP nonces must never be paired with prerendered HTML.
export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthBoundary>{children}</AuthBoundary>;
}
