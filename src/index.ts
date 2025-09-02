import { Command } from "commander";
import { loadPlayers } from "./io/index.js";
import { assignTeams } from "./services/index.js";
import { writeAssignmentsCsv } from "./utils/index.js";

const program = new Command();

program
  .name("gyld-challenge")
  .description(
    "Reassign players into N teams with balanced size and engagement"
  )
  .option("--teams <n>", "number of teams", (v) => parseInt(v, 10))
  .option("--seed <n>", "optional seed for deterministic tie-break", (v) =>
    parseInt(v, 10)
  )
  .option("--input <path>", "path to Level A CSV", "data/level_a_players.csv")
  .option("--output <dir>", "output directory", "output")
  .action(async (opts) => {
    const teamCount = opts.teams;
    if (!Number.isInteger(teamCount) || teamCount <= 0) {
      console.error("Error: --teams must be a positive integer");
      process.exit(1);
    }

    const players = await loadPlayers(opts.input);
    const result = assignTeams(players, { teams: teamCount, seed: opts.seed });

    console.log("=== Team Summary ===");
    for (const t of result.teams) {
      const size = t.members.length;
      const avgPoints =
        result.fairness.avg_points_by_team.find((a) => a.team === t.id)
          ?.avg_points ?? 0;
      console.log(
        `Team ${t.id} → size: ${size}, avg historical_points_earned: ${avgPoints}`
      );
    }
    console.log();
    console.log("Justification:");
    console.log(
      "Players are scored on engagement (points, events, recency/streak) and greedily placed into the currently lowest total-score team,"
    );
    console.log(
      "keeping sizes within ±1 and distributing top performers. Deterministic order via seeded tie-breaks."
    );
    console.log();

    await writeAssignmentsCsv(result.assignments, opts.output);

    console.log("Sample assignments:");
    for (const row of result.assignments.slice(0, 10)) {
      console.log(`${row.player_id} -> Team ${row.new_team}`);
    }
    console.log();
    console.log(
      `Wrote ${result.assignments.length} assignments to ${opts.output}/assignments.csv`
    );
  });

program.parseAsync().catch((err) => {
  console.error(err);
  process.exit(1);
});
