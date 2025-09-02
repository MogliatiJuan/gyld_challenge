import type { Team, Player } from "../domain/index.js";
import { computeRanges, scoreOf, DefaultWeights } from "./scoring.js";

export type AssignmentOptions = {
  teams: number;
  seed?: number;
};

export type AssignmentResult = {
  teams: Team[];
  assignments: { player_id: string; new_team: number }[];
  fairness: {
    avg_points_by_team: { team: number; avg_points: number }[];
  };
};

// Simple FNV-1a 32-bit
function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const seededTiebreak = (seed: number | undefined, id: string) =>
  ((seed ?? 0) ^ hash32(id)) >>> 0;

export const assignTeams = (
  allPlayers: Player[],
  options: AssignmentOptions
): AssignmentResult => {
  if (!Number.isInteger(options.teams) || options.teams <= 0) {
    throw new Error("teams must be a positive integer");
  }
  const teamCount = Math.floor(options.teams);

  const featureRanges = computeRanges(allPlayers);
  const scoredPlayers = allPlayers.map((player) => ({
    player,
    score: scoreOf(player, featureRanges, DefaultWeights),
  }));

  scoredPlayers.sort((a, b) => {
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
  });

  const totalPlayers = scoredPlayers.length;
  const baseTeamSize = Math.floor(totalPlayers / teamCount);
  const extraSpots = totalPlayers % teamCount;

  const initializedTeams: Team[] = Array.from(
    { length: teamCount },
    (_, index) => ({
      id: index + 1,
      capacity: baseTeamSize + (index < extraSpots ? 1 : 0),
      members: [],
      totalScore: 0,
    })
  );

  for (const scored of scoredPlayers) {
    const availableTeams = initializedTeams.filter(
      (team) => team.members.length < team.capacity
    );

    availableTeams.sort((teamA, teamB) => {
      if (teamA.totalScore !== teamB.totalScore)
        return teamA.totalScore - teamB.totalScore;
      if (teamA.members.length !== teamB.members.length)
        return teamA.members.length - teamB.members.length;
      return teamA.id - teamB.id;
    });

    const chosenTeam = availableTeams[0];
    if (!chosenTeam) throw new Error("No available team to assign player.");

    chosenTeam.members.push(scored.player);
    chosenTeam.totalScore += scored.score;
  }

  const assignments = initializedTeams.flatMap((team) =>
    team.members.map((member) => ({
      player_id: member.player_id,
      new_team: team.id,
    }))
  );

  const avg_points_by_team = initializedTeams.map((team) => {
    const totalPoints = team.members.reduce(
      (sum, member) => sum + (member.historical_points_earned ?? 0),
      0
    );
    const avg = team.members.length > 0 ? totalPoints / team.members.length : 0;
    return { team: team.id, avg_points: Number(avg.toFixed(2)) };
  });

  return {
    teams: initializedTeams,
    assignments,
    fairness: { avg_points_by_team },
  };
};
