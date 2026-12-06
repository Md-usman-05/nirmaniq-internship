"use client"; // Mandatory in Next.js App Router

import { useEffect, startTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorFallback } from "@/components/error/ErrorFallback";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  const router = useRouter();

  useEffect(() => {
    // Log route-level crashes to Sentry / backend telemetry
    console.error("[Dashboard Route Error]", error);
  }, [error]);

  // Coordinated recovery for both Server Component and Client Component failures
  const handleRetry = () => {
    startTransition(() => {
      router.refresh(); // 1. Ask Next.js server to re-run Server Components fresh
      reset();          // 2. Clear the client Error Boundary atomically
    });
  };

  return (
    <main className="container mx-auto px-6 py-12">
      <ErrorFallback
        variant="page"
        title="Dashboard encountered an error"
        description="We couldn't render this page. Your sidebar and other routes are unaffected."
        errorMessage={error.message}
        digest={error.digest}
        onRetry={handleRetry}
        onGoHome={() => router.push("/")}
      />
    </main>
  );
}