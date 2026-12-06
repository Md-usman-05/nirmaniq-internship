import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const BASE_URL = "http://localhost:3000";

const TARGETS = [
  { name: "Home Hub", path: "/" },
  { name: "Exercise 1 (Error Boundaries)", path: "/exercise-1" },
  { name: "Exercise 2 (Skeletons -> Loaded)", path: "/exercise-2", waitForLoaded: true },
  { name: "Exercise 3 (Empty States)", path: "/exercise-3" },
  { name: "Exercise 4 (Keyboard Shortcuts)", path: "/exercise-4" },
  { name: "Exercise 4 (Search Dialog Open)", path: "/exercise-4", openSearchModal: true },
  { name: "Exercise 5 (Live Axe Audit Lab)", path: "/exercise-5" },
];

async function runAudit() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  let totalViolations = 0;

  console.log("\n=== Running axe-core WCAG 2.1 AA + Best-Practice Audit ===\n");

  for (const target of TARGETS) {
    await page.goto(`${BASE_URL}${target.path}`, { waitUntil: "networkidle" });

    // Wait for Exercise 2's staggered Suspense skeletons to finish streaming
    if (target.waitForLoaded) {
      await page.waitForFunction(
        () => !document.querySelector('[aria-busy="true"]'),
        { timeout: 10000 }
      );
    }

    // Open Exercise 4's Ctrl+K Search Dialog so axe audits the modal DOM too
    if (target.openSearchModal) {
      await page.keyboard.press("Control+k");
      await page.waitForSelector('[role="dialog"]', { timeout: 3000 });
    }

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
      .analyze();

    const count = results.violations.length;
    totalViolations += count;

    if (count === 0) {
      console.log(`PASS  ${target.name} (${target.path}) — 0 violations`);
    } else {
      console.log(`FAIL  ${target.name} (${target.path}) — ${count} violation(s):`);
      for (const v of results.violations) {
        console.log(`   [${v.impact?.toUpperCase()}] ${v.id}: ${v.help}`);
        for (const node of v.nodes) {
          console.log(`      Node: ${node.html}`);
          console.log(`      Fix:  ${node.failureSummary?.replace(/\n/g, " ")}`);
        }
      }
      console.log("");
    }
  }

  await browser.close();

  console.log(`\n=== Audit Complete: ${totalViolations} total violation(s) ===\n`);
  process.exit(totalViolations > 0 ? 1 : 0);
}

runAudit().catch((err) => {
  console.error("Audit failed to run. Make sure `npm run dev` is running on port 3000.\n", err);
  process.exit(1);
});