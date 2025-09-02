import type { Player } from "../domain/index.js";

export type ScoreWeights = {
  pointsEarned: number;
  eventsParticipated: number;
  daysActive: number;
  streak: number;
};

export const DefaultWeights: ScoreWeights = {
  pointsEarned: 0.4,
  daysActive: 0.3,
  eventsParticipated: 0.2,
  streak: 0.1,
};

type Range = { min: number; max: number };

export type FeatureRanges = {
  pointsEarned: Range;
  eventsParticipated: Range;
  daysActive: Range;
  streak: Range;
};

const normalizeToUnit = (value: number | undefined, range: Range): number => {
  if (value === undefined || Number.isNaN(value)) return 0;
  if (range.max <= range.min) return 0;
  return (value - range.min) / (range.max - range.min);
};

const minMaxOf = (values: number[]): Range => {
  const finiteValues = values.filter(Number.isFinite);
  if (finiteValues.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...finiteValues), max: Math.max(...finiteValues) };
};

export const computeRanges = (players: Player[]): FeatureRanges => {
  return {
    pointsEarned: minMaxOf(players.map((p) => p.historical_points_earned ?? 0)),
    eventsParticipated: minMaxOf(
      players.map((p) => p.historical_events_participated ?? 0)
    ),
    daysActive: minMaxOf(players.map((p) => p.days_active_last_30 ?? 0)),
    streak: minMaxOf(players.map((p) => p.current_streak_value ?? 0)),
  };
};

export const scoreOf = (
  player: Player,
  featureRanges: FeatureRanges,
  weights: ScoreWeights = DefaultWeights
): number => {
  const points = normalizeToUnit(
    player.historical_points_earned,
    featureRanges.pointsEarned
  );
  const events = normalizeToUnit(
    player.historical_events_participated,
    featureRanges.eventsParticipated
  );
  const days = normalizeToUnit(
    player.days_active_last_30,
    featureRanges.daysActive
  );
  const streak = normalizeToUnit(
    player.current_streak_value,
    featureRanges.streak
  );

  return (
    weights.pointsEarned * points +
    weights.eventsParticipated * events +
    weights.daysActive * days +
    weights.streak * streak
  );
};
