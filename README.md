# Gyld Mini Take-Home — Team Re-Assignment

## Requirements

- Node.js **>= 20** (the CLI uses `commander@14`, which requires Node 20 or newer).
- npm 8+
  > Check your version with: `node -v`

## 🚀 How to run

```bash
# install deps
npm install

# run with N teams and optional seed
npm start -- --teams 3 --seed 42

# custom input or output
npm start -- --teams 4 --input data/level_a_players.csv --output output
```

- **Default input**: `data/level_a_players.csv`
- **Default output**: writes `output/assignments.csv`

---

## 🧩 Approach

1. **Scoring players**

   - Each player is scored using normalized weighted features:
     - `historical_points_earned` (40%)
     - `days_active_last_30` (30%)
     - `historical_events_participated` (20%)
     - `current_streak_value` (10%)
   - Features are normalized to `[0,1]` so no single metric dominates.

2. **Sorting order**  
   Players are sorted deterministically by:

   1. `score` (descending)
   2. `last_active_ts` (descending)
   3. `days_active_last_30` (descending)
   4. `seededHash(player_id)` (ascending, stable + seed-dependent)

3. **Capacity planning**

- Divide the total number of players by the number of teams.
- Most teams will get the base size (the whole-number part of that division).
- The remaining teams will each get one extra player.

  This guarantees all teams end up nearly the same size, with at most a 1-player difference.

4. **Greedy balancing**

   - Traverse players in sorted order.
   - Assign each to the eligible team with:
     1. Lowest current totalScore
     2. Then fewer members
     3. Then lower team id

   This spreads strong players across teams and keeps them balanced.

5. **Fairness stat**
   - Reports average `historical_points_earned` per team.
   - Intuitive to the community and easy to validate.

---

## 🎯 Modeling choice

I chose to **normalize and weight features** instead of using raw values.  
This prevents metrics on different scales (e.g., points in the thousands vs. streaks under 30) from skewing the score.  
The chosen weights emphasize **recent and consistent engagement** (`days_active_last_30`) alongside achievement (`points_earned`).

---

## 🔑 Tie-break rule

Exact order:  
`score (desc)` → `last_active_ts (desc)` → `days_active_last_30 (desc)` → `seeded(player_id) (asc)`

---

## ⚖️ Tradeoffs (timebox)

- Kept weights simple and fixed; in production I’d tune or make configurable.
- Only one fairness metric (average points). More could strengthen trust (e.g., adding variance or standard deviation).
- Did not implement Level B feature engineering to save time.
- Used a pragmatic `(any)` cast in the CSV loader for numeric fields to keep parsing simple under time pressure.
  - **Why**: TypeScript does not allow assigning `number` to arbitrary `keyof Player` safely, so `(any)` avoided boilerplate utility types.
  - In production, I’d replace with a type-safe helper restricted to numeric keys.

---

## 📌 Assumptions

- CSV headers match exactly the Level A dataset spec (`player_id`, `current_team_id`, etc.).
- Missing numeric values are treated as `0`.
- Input always contains at least as many players as teams.
- Used only Level A dataset.

---

## 🤖 AI usage

I used AI during this challenge for support on tasks that would otherwise
consume time without changing the core logic:

- **Validations & helper functions**: generating simple utilities (`toNum`, `writeCsv`)
  and type-safe data parsing boilerplate for CSV rows.
- **Tie-break logic**: I had never implemented a deterministic seeded tie-break before,
  so I leaned on AI to propose a standard approach (FNV-1a hash + seed).
- **README and explanations**: drafting documentation sections so I could focus my
  effort on the core assignment logic.

---

## 🔄 Seed behavior

- The seed is only used as the **last tie-breaker**.
- If no players tie on score + recency + days active, different seeds may produce identical results.
- This is expected and keeps the algorithm deterministic and fair.
- With more time, I could add a tiny seeded jitter to scores so the seed always changes assignments.

---

## ✨ If I had more time…

- Report additional **fairness stats** (e.g., standard deviation of scores) to capture not only average team strength but also the spread, making the shuffle more transparent and trustworthy.
- Set up a **shared ESLint + Prettier configuration** so the whole team uses the same code style.
- Add **Husky** pre-commit hooks to enforce linting, formatting, and tests before pushing.
- Implement **unit and integration tests with Jest**, including coverage reports.
- Containerize with **Docker & Docker Compose** (especially if more services/databases are added) so reviewers and teammates can spin up the app quickly in a reproducible environment.
- Add **Coveralls (or Codecov) with a coverage badge** in the README to track and display test coverage.
- Configure **CI/CD with CircleCI** (or GitHub Actions) to automate build, test, and deploy pipelines.
- Add **Swagger/OpenAPI documentation** if the service scaled into an API, to give reviewers and teammates a live contract of endpoints.
- Improve **config management** (e.g., dotenv + typed config loader) for multiple environments (dev, staging, prod).
- Strengthen **observability** with structured logging and health checks to prepare for production readiness.
- **Decouple business logic from the CSV data source (Clean Architecture / Ports & Adapters).** Today the app reads directly from CSV; if this evolved into an API or a more robust backend, I would make the core **data-source agnostic**. Concretely:
  - Separate **domain** (entities/rules), **application** (use cases/services), **infrastructure** (adapters for CSV/DB/HTTP), and **interface** (CLI/HTTP).
  - Define **repository interfaces** in the application layer and provide adapters (CSV now; database or HTTP later) so switching backends doesn’t change business logic.
  - Introduce writer/publisher ports for outputs (CSV today; DB/queue tomorrow), keeping use cases **pure and testable**.
  - Benefits: smaller diffs when adding a DB or exposing an API, **easier testing** with in-memory fakes, and clear separation of concerns (I/O, retries, transactions, idempotency) confined to adapters—not the business logic.

---

## 🕒 Time spent

**~1h 45m**
