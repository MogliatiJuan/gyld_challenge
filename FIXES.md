# FIXES.md — Concrete corrections to AI output (files & snippets)

> These are specific changes I made to AI-assisted code so the solution is deterministic,
> resilient under the timebox, and easy to review.

---

## 1) CSV parsing & typing
- Files: `src/toNum.ts` (used by the CSV loader)
- Issue with AI output:
  - Proposed a broad index-signature approach that weakened typing and sometimes produced `NaN`.
- Fix I applied:
  - Implemented a small, explicit caster that returns `undefined` for blanks or non-finite numbers.
  - The scoring/normalization pipeline treats `undefined` as 0, avoiding `NaN` while keeping semantics clear.

**Snippet (matches code):**
```ts
// toNum.ts
export function toNum(value: string | undefined): number | undefined {
  if (value === undefined || value === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}
```

---

## 2) Deterministic tie-break order
- File: `src/teamAssigner.ts`
- Issue with AI output:
  - Mixed asc/desc directions and compared possibly undefined numeric fields directly.
- Fix I applied:
  - Explicit, documented comparator with null-safe reads and a final seeded tie-breaker.
  - Exact order: **score (desc) → last_active_ts (desc) → days_active_last_30 (desc) → seeded(player_id) (asc)**.

**Snippet (matches code):**
```ts
// teamAssigner.ts — deterministic tie-break order:
// 1) score (desc) → 2) last_active_ts (desc) → 3) days_active_last_30 (desc) → 4) seeded(player_id) (asc)
if (b.score !== a.score) return b.score - a.score;

const lastActiveA = a.player.last_active_ts ?? 0;
const lastActiveB = b.player.last_active_ts ?? 0;
if (lastActiveB !== lastActiveA) return lastActiveB - lastActiveA;

const daysActiveA = a.player.days_active_last_30 ?? 0;
const daysActiveB = b.player.days_active_last_30 ?? 0;
if (daysActiveB !== daysActiveA) return daysActiveB - daysActiveA;

return (
  seededTiebreak(options.seed, a.player.player_id) -
  seededTiebreak(options.seed, b.player.player_id)
);
```

---

## 3) Seed usage (reproducibility without biasing scores)
- Files: `src/teamAssigner.ts`, `src/scoring.ts`
- Issue with AI output:
  - Early drafts mixed the seed into score computation, making runs incomparable and hurting fairness.
- Fix I applied:
  - The seed is used **only** as the **final** tie-breaker. Scores are seed-independent.

**Rationale:** keeps full determinism while preventing "seed gaming" of team strength.

---

## 4) CLI validation & guard rails
- File: `src/index.ts`
- Issue with AI output:
  - Lacked defensive checks for invalid `--teams`.
- Fix I applied:
  - Validate that `--teams` is a positive integer and exit with a clear error message.
  - (If desired to match the brief more strictly, this can be tightened to `>= 2`.)

**Snippet (matches code):**
```ts
// index.ts
const teamCount = opts.teams;
if (!Number.isInteger(teamCount) || teamCount <= 0) {
  console.error("Error: --teams must be a positive integer");
  process.exit(1);
}
```

---

## 5) Output writer robustness (CSV)
- File: `src/writeCsv.ts`
- Issue with AI output:
  - Assumed the output directory existed and occasionally used incorrect newline escapes in examples.
- Fix I applied:
  - Ensure the directory exists, write a header row, and escape CSV fields properly (quotes doubled when needed).
  - Use literal newlines `n` (not "n").

**Snippet (matches code):**
```ts
// writeCsv.ts
import fs from "node:fs";
import path from "node:path";

export const writeAssignmentsCsv = async (
  rows: { player_id: string; new_team: number }[],
  outDir: string
): Promise<void> => {
  const dir = path.resolve(process.cwd(), outDir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const filePath = path.join(dir, "assignments.csv");
  const header = "player_id,new_teamn";
  const body = rows.map(r => `${escapeCsv(r.player_id)},${r.new_team}`).join("n");

  fs.writeFileSync(filePath, header + body, "utf8");
};

const escapeCsv = (s: string) =>
  s.includes(",") || s.includes('"') || s.includes("n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
```

---

### Minor cleanup
- Removed unused dependencies and kept the CLI lean.
- Confirmed TypeScript config is compatible with Node 20+ (required by `commander@14`).
