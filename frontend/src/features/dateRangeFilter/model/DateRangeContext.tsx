import { createContext } from 'react';

import { parseYMD } from '@/shared/util/dates';

export type DateRange = {
  startDate: string; // yyyy-mm-dd
  endDate: string;   // yyyy-mm-dd
};

export type PresetKey = 'last7d' | 'last4w' | 'last12w' | 'ytd' | 'last365' | 'custom';

export const PRESETS: Array<{ key: PresetKey; label: string }> = [
  { key: 'last7d', label: 'Last 7 days' },
  { key: 'last4w', label: 'Last 4 weeks' },
  { key: 'last12w', label: 'Last 12 weeks' },
  { key: 'ytd', label: 'YTD' },
  { key: 'last365', label: 'Last 365 days' },
];

export type DateRangeContextValue = {
  range: DateRange;
  setRange: (next: DateRange) => void;

  // convenient setters
  setStartDate: (startDate: string) => void;
  setEndDate: (endDate: string) => void;

  // optional: presets
  preset: PresetKey;
  setPreset: (preset: PresetKey) => void;

  // useful for react-query query keys
  queryParams: DateRange;
};

export const DateRangeContext = createContext<DateRangeContextValue | null>(null);

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function toYMD(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function startOfYear(d: Date) {
  return new Date(d.getFullYear(), 0, 1);
}

function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export function shiftRange(range: DateRange, days: number): DateRange {
  const start = addDays(parseYMD(range.startDate), days);
  const end = addDays(parseYMD(range.endDate), days);
  return { startDate: toYMD(start), endDate: toYMD(end) };
}

export function getPresetRange(preset: PresetKey, now = new Date()): DateRange {
  const endDate = toYMD(now);

  if (preset === 'ytd') {
    return { startDate: toYMD(startOfYear(now)), endDate };
  }
  if (preset === 'last7d') {
    return { startDate: toYMD(addDays(now, -7)), endDate };
  }
  if (preset === 'last4w') {
    return { startDate: toYMD(addDays(now, -28)), endDate };
  }
  if (preset === 'last12w') {
    return { startDate: toYMD(addDays(now, -84)), endDate };
  }
  // last365
  return { startDate: toYMD(addDays(now, -365)), endDate };
}

