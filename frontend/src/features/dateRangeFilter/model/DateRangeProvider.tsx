import React, { useCallback, useMemo } from 'react';
import { useSearchParams } from "react-router-dom";

import {
    type DateRange,
    DateRangeContext,
    type DateRangeContextValue,
    getPresetRange,
    type Preset,
} from './DateRangeContext';
import { type PresetKey, PRESETS } from './DateRangeContext';

function presetForRange(range: DateRange): PresetKey | "custom" {
    const match = PRESETS.find((preset) => {
        const presetRange = getPresetRange(preset.key);

        return (
            presetRange.startDate === range.startDate &&
            presetRange.endDate === range.endDate
        );
    });

    return match?.key ?? "custom";
}

export function DateRangeProvider({
    children,
    defaultPreset = 'ytd',
}: {
    children: React.ReactNode;
    defaultPreset?: Preset;
}) {

    const [searchParams, setSearchParams] = useSearchParams();

    const defaultRange = useMemo(
        () => getPresetRange(defaultPreset),
        [defaultPreset]
    );

    const range = useMemo<DateRange>(() => {
        return {
            startDate: searchParams.get("startDate") ?? defaultRange.startDate,
            endDate: searchParams.get("endDate") ?? defaultRange.endDate,
        };
    }, [searchParams, defaultRange]);

    const preset = useMemo(() => {
        return presetForRange(range);
    }, [range]);

    const updateUrlRange = useCallback(
        (next: DateRange) => {
            setSearchParams((prev) => {
                const params = new URLSearchParams(prev);

                params.set("startDate", next.startDate);
                params.set("endDate", next.endDate);

                return params;
            });
        },
        [setSearchParams]
    );

    const setPreset = useCallback(
        (p: PresetKey) => {
            updateUrlRange(getPresetRange(p));
        },
        [updateUrlRange]
    );

    const setRange = useCallback((next: DateRange) => {
        // When user manually sets dates, we keep preset but you could also set preset to something like 'custom'
        updateUrlRange(next);
    }, []);

    const setStartDate = useCallback(
        (startDate: string) => {
            updateUrlRange({
                ...range,
                startDate,
            });
        },
        [range, updateUrlRange]
    );

    const setEndDate = useCallback(
        (endDate: string) => {
            updateUrlRange({
                ...range,
                endDate,
            });
        },
        [range, updateUrlRange]
    );

    const value = useMemo<DateRangeContextValue>(() => {
        return {
            range,
            setRange,
            setStartDate,
            setEndDate,
            preset,
            setPreset,
            queryParams: range, // same shape your hooks expect
        };
    }, [range, preset, setPreset, setRange, setStartDate, setEndDate]);

    return (
        <DateRangeContext.Provider value={value}>
            {children}
        </DateRangeContext.Provider>
    );
}
