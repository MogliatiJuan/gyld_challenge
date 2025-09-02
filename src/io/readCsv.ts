import fs from "node:fs";
import { parse } from "csv-parse";
import type { Player } from "../domain/index.js";
import { toNum } from "../utils/index.js";

export const loadPlayers = async (csvPath: string): Promise<Player[]> => {
  if (!fs.existsSync(csvPath)) {
    console.error("Input file not found:", csvPath);
    process.exit(1);
  }

  const parsedRows: Record<string, string>[] = await new Promise(
    (resolve, reject) => {
      const collectedRows: Record<string, string>[] = [];

      fs.createReadStream(csvPath)
        .pipe(parse({ columns: true, trim: true, skip_empty_lines: true }))
        .on("data", (row) => collectedRows.push(row))
        .on("end", () => resolve(collectedRows))
        .on("error", reject);
    }
  );

  return parsedRows.map((raw) => {
    const playerId = (raw.player_id ?? "").toString().trim();
    if (!playerId) throw new Error("player_id missing");

    const player: Player = { player_id: playerId };

    const currentTeamId = raw.current_team_id?.trim();
    if (currentTeamId) player.current_team_id = currentTeamId;

    const currentTeamName = raw.current_team_name?.trim();
    if (currentTeamName) player.current_team_name = currentTeamName;

    const setNumericField = (key: keyof Player, value?: string) => {
      const numberValue = toNum(value);
      if (numberValue !== undefined) (player as any)[key] = numberValue;
    };

    setNumericField(
      "historical_events_participated",
      raw.historical_events_participated
    );
    setNumericField(
      "historical_event_engagements",
      raw.historical_event_engagements
    );
    setNumericField("historical_points_earned", raw.historical_points_earned);
    setNumericField("historical_points_spent", raw.historical_points_spent);
    setNumericField("current_total_points", raw.current_total_points);
    setNumericField("historical_messages_sent", raw.historical_messages_sent);
    setNumericField("days_active_last_30", raw.days_active_last_30);
    setNumericField("current_streak_value", raw.current_streak_value);

    const lastActiveTs = raw.last_active_ts?.trim();
    if (lastActiveTs) setNumericField("last_active_ts", lastActiveTs);

    return player;
  });
};
