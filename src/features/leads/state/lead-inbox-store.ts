"use client";

import { create } from "zustand";
import type { LeadSource, LeadStatus, LeadTemperature } from "@/lib/leads/constants";

export type LeadInboxFilters = {
  status: LeadStatus[];
  temperature: LeadTemperature[];
  source: LeadSource[];
};

type LeadInboxState = {
  q: string;
  filters: LeadInboxFilters;
  selection: Record<string, true>;
  selectionMode: boolean;
  setQuery: (q: string) => void;
  setFilters: (filters: Partial<LeadInboxFilters>) => void;
  enterSelectionMode: () => void;
  exitSelectionMode: () => void;
  toggleSelected: (leadId: string) => void;
  clearSelection: () => void;
  selectAll: (leadIds: string[]) => void;
};

export const useLeadInboxStore = create<LeadInboxState>((set) => ({
  q: "",
  filters: { status: [], temperature: [], source: [] },
  selection: {},
  selectionMode: false,

  setQuery: (q) => set({ q }),
  setFilters: (filters) => set((s) => ({ filters: { ...s.filters, ...filters } })),

  enterSelectionMode: () => set({ selectionMode: true }),
  exitSelectionMode: () => set({ selectionMode: false, selection: {} }),

  toggleSelected: (leadId) =>
    set((s) => {
      const next = { ...s.selection };
      if (next[leadId]) delete next[leadId];
      else next[leadId] = true;
      return { selection: next, selectionMode: true };
    }),

  clearSelection: () => set({ selection: {}, selectionMode: false }),

  selectAll: (leadIds) =>
    set(() => {
      const next: Record<string, true> = {};
      leadIds.forEach((id) => {
        next[id] = true;
      });
      return { selection: next, selectionMode: leadIds.length > 0 };
    }),
}));

