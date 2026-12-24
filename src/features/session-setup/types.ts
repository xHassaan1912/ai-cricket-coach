import type { Handedness, RoleId, ShotType, SportId } from "@/types";

export interface SessionConfig {
  sport: SportId;
  role: RoleId;
  handedness: Handedness;
  shot: ShotType;
}

export const DEFAULT_SESSION_CONFIG: SessionConfig = {
  sport: "cricket",
  role: "batsman",
  handedness: "right",
  shot: "cover_drive",
};
