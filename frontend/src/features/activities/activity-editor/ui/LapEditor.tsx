import React from 'react';
import { Trash2 } from 'lucide-react';

import type { Lap } from '@entities/activities/model';
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

interface LapEditorProps {
  laps: Lap[];
  setLaps: (laps: Lap[]) => void;
}

const LapEditor: React.FC<LapEditorProps> = ({ laps, setLaps }) => {
  const handleDistanceChange = (index: number, value: string) => {
    const updated = [...laps];
    updated[index].lap_distance = value === '' ? 0 : parseFloat(value) || 0;
    setLaps(updated);
  };

  const handleTimeChange = (index: number, value: string) => {
    const regex = /^\d{0,2}:?\d{0,2}$/;
    if (value === '' || regex.test(value)) {
      const updated = [...laps];
      updated[index].lap_time = value;
      setLaps(updated);
    }
  };

  const handleLapTypeChange = (
    index: number,
    value: Lap["lap_type"]
  ) => {
    const updated = [...laps];
    updated[index].lap_type = value;
    setLaps(updated);
    console.log(laps)
  };

  const addLap = () => {
    const nextLapNumber = laps.length;
    setLaps([...laps, { lap_number: nextLapNumber, lap_distance: -1, lap_time: '', lap_type: 'active' }]);
  };

  const removeLap = (index: number) => {
    const updated = laps
      .filter((_, i) => i !== index)
      .map((lap, i) => ({
        ...lap,
        lap_number: i + 1,
      }));
    setLaps(updated);
  };

  return (
    <div className="mb-6">
      <h3 className="text-md text-charcoal mb-3 font-semibold">Workout Laps</h3>

      <div className="grid grid-cols-[80px_1fr_1fr_1fr_40px] items-center gap-2">
        {/* Column headers (only once) */}
        <div></div>
        <div className="text-sm font-medium text-gray-500">Distance</div>
        <div className="text-sm font-medium text-gray-500">Time</div>
        <div className="text-sm font-medium text-gray-500">Type</div>
        <div></div>

        {/* Lap rows */}
        {laps.sort((a, b) => a.lap_number - b.lap_number).map((lap, index) => (
          <React.Fragment key={index}>
            <div className="flex h-[40px] items-center text-sm text-muted-foreground">Lap {lap.lap_number + 1}</div>

            <Input
              type="number"
              step="0.1"
              className="w-full p-2 text-sm"
              value={
                lap.lap_distance != null && lap.lap_distance >= 0
                  ? lap.lap_distance.toString()
                  : ''
              }
              onChange={(e) => handleDistanceChange(index, e.target.value)}
            />

            <Input
              type="text"
              placeholder="MM:SS"
              className="w-full p-2 text-sm"
              value={lap.lap_time}
              onChange={(e) => handleTimeChange(index, e.target.value)}
            />

            <div className="w-full">
              <Select
                value={lap.lap_type ?? "Active"}
                onValueChange={(value) => handleLapTypeChange(index, value as Lap["lap_type"])}
              >
                <SelectTrigger >
                  <SelectValue placeholder="Lap type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="rest">Rest</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex h-[40px] items-center justify-center">
              {laps.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeLap(index)}
                  className="text-error bg-bard/95 hover:text-red-700"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          </React.Fragment>
        ))}
      </div>

      <Button
        type="button"
        onClick={() => addLap()}
        variant="ghost"
        className="mt-3 text-sm"

      >
        + Add Lap
      </Button>
    </div>
  );
};

export default LapEditor;
