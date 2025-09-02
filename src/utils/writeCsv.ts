import fs from "node:fs";
import path from "node:path";

export const writeAssignmentsCsv = async (
  rows: { player_id: string; new_team: number }[],
  outDir: string
): Promise<void> => {
  const dir = path.resolve(process.cwd(), outDir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const filePath = path.join(dir, "assignments.csv");
  const header = "player_id,new_team\n";
  const body = rows.map(r => `${escapeCsv(r.player_id)},${r.new_team}`).join("\n");

  fs.writeFileSync(filePath, header + body, "utf8");
};

const escapeCsv = (s: string) =>
  s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
