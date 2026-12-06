import Link from "next/link";

const EXERCISES = [
  {
    href: "/exercise-1",
    title: "Exercise 1: Error Boundaries",
    description: "Page-level and component-level crash isolation with Try Again recovery.",
  },
  {
    href: "/exercise-2",
    title: "Exercise 2: Layout-Matched Skeletons",
    description: "Progressive Suspense streaming replacing spinners with zero CLS.",
  },
  {
    href: "/exercise-3",
    title: "Exercise 3: Empty States",
    description: "Custom SVG illustrations and actionable CTAs for zero-data views.",
  },
  {
    href: "/exercise-4",
    title: "Exercise 4: Keyboard Shortcuts",
    description: "Global Ctrl+K search, input-guarded N modal, and Escape dismissal.",
  },
  {
    href: "/exercise-5",
    title: "Exercise 5: Axe-Core Accessibility Audit",
    description: "In-browser axe-core scanner comparing broken vs. WCAG-compliant UI.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="border-b pb-4">
        <h1 className="text-2xl font-bold tracking-tight">
          Day 19: Error Handling, Loading States &amp; UX Polish
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Select an exercise below or run <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">npm run a11y:audit</code> to scan all routes.
        </p>
      </header>

      <nav aria-label="Day 19 exercises">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {EXERCISES.map((ex) => (
            <li key={ex.href}>
              <Link
                href={ex.href}
                className="block h-full rounded-xl border bg-card p-5 shadow-sm transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <h2 className="text-base font-semibold">{ex.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{ex.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}