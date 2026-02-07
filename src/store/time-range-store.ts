import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { LocalStorage } from "@raycast/api";

type TimeRange =
  | "30min"
  | "lastHour"
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "6m"
  | "12m"
  | "monthToDate"
  | "lastMonth"
  | "yearToDate"
  | "lastYear";

interface TimeRangeStore {
  selectedRange: TimeRange;
  setSelectedRange: (range: TimeRange) => void;
}

// Custom storage adapter for Raycast's LocalStorage
const raycastStorage = {
  getItem: async (name: string): Promise<string | null> => {
    const value = await LocalStorage.getItem<string>(name);
    return value ?? null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await LocalStorage.setItem(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await LocalStorage.removeItem(name);
  },
};

export const useTimeRangeStore = create<TimeRangeStore>()(
  persist(
    (set) => ({
      selectedRange: "30d",
      setSelectedRange: (range) => set({ selectedRange: range }),
    }),
    {
      name: "openpanel-time-range",
      storage: createJSONStorage(() => raycastStorage),
    },
  ),
);
