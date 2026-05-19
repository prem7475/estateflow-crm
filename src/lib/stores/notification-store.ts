"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import type { AppNotification, NotificationType } from "@/types/notifications";

function nowMinus(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

const mock: AppNotification[] = [
  {
    id: nanoid(),
    type: "new_lead",
    title: "New lead assigned",
    body: "Rahul Sharma • 3BHK in Gurgaon",
    href: "/leads",
    createdAt: nowMinus(4),
    read: false,
  },
  {
    id: nanoid(),
    type: "followup_due",
    title: "Follow-up due",
    body: "2 follow-ups due in the next hour",
    href: "/followups",
    createdAt: nowMinus(18),
    read: false,
  },
  {
    id: nanoid(),
    type: "property_shared",
    title: "Property shared",
    body: "Property 7 sent via WhatsApp",
    href: "/properties",
    createdAt: nowMinus(62),
    read: true,
  },
];

type Store = {
  items: AppNotification[];
  unread: number;
  markAllRead: () => void;
  markRead: (id: string) => void;
  push: (n: Omit<AppNotification, "id" | "createdAt" | "read"> & { type: NotificationType }) => void;
};

export const useNotificationStore = create<Store>((set) => ({
  items: mock,
  unread: mock.filter((n) => !n.read).length,
  markAllRead: () =>
    set((s) => ({
      items: s.items.map((n) => ({ ...n, read: true })),
      unread: 0,
    })),
  markRead: (id) =>
    set((s) => {
      const items = s.items.map((n) => (n.id === id ? { ...n, read: true } : n));
      return { items, unread: items.filter((n) => !n.read).length };
    }),
  push: (n) =>
    set((s) => {
      const item: AppNotification = {
        id: nanoid(),
        type: n.type,
        title: n.title,
        body: n.body,
        href: n.href,
        createdAt: new Date().toISOString(),
        read: false,
      };
      const items = [item, ...s.items].slice(0, 50);
      return { items, unread: items.filter((x) => !x.read).length };
    }),
}));
