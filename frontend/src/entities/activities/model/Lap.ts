export interface Lap {
  lap_number: number;
  lap_type: "active" | "rest";
  lap_speed?: number;
  lap_time: string;
  lap_distance: number;
}
