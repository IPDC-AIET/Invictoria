"use client";

import { createContext, useContext } from "react";

export const DashboardSearchContext = createContext("");

export function useDashboardSearch(): string {
  return useContext(DashboardSearchContext);
}
