"use client";

import { createContext, useContext, useState } from "react";

export const RANGES = [
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "90d", label: "Last 90 days", days: 90 },
  { value: "12m", label: "Last 12 months", days: 365 },
] as const;
export type RangeValue = (typeof RANGES)[number]["value"];

const Ctx = createContext<{ range: RangeValue; setRange: (r: RangeValue) => void; days: number }>({
  range: "30d",
  setRange: () => {},
  days: 30,
});

export function DateRangeProvider({ children }: { children: React.ReactNode }) {
  const [range, setRange] = useState<RangeValue>("30d");
  const days = RANGES.find((r) => r.value === range)!.days;
  return <Ctx.Provider value={{ range, setRange, days }}>{children}</Ctx.Provider>;
}

export const useDateRange = () => useContext(Ctx);
