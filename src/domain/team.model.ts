import type { Player } from "./player.model.js";

export interface Team {
  id: number;
  capacity: number;
  members: Player[];
  totalScore: number;
}