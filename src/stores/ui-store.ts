import { create } from "zustand";
import type { ContextMenuState } from "@/types";

interface UIState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  currentView: string;
  libraryView: string;
  nowPlayingBarStyle: "full" | "compact" | "hidden";
  modalOpen: boolean;
  modalType: string | null;
  modalData: unknown;
  contextMenu: ContextMenuState | null;
  theme: string;
  accentColor: string;
  fontSize: number;
  searchOpen: boolean;

  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  setView: (view: string) => void;
  setLibraryView: (view: string) => void;
  setNowPlayingBarStyle: (style: "full" | "compact" | "hidden") => void;
  openModal: (type: string, data?: unknown) => void;
  closeModal: () => void;
  openContextMenu: (menu: ContextMenuState) => void;
  closeContextMenu: () => void;
  setTheme: (theme: string) => void;
  setAccentColor: (color: string) => void;
  setFontSize: (size: number) => void;
  setSearchOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  sidebarWidth: 240,
  currentView: "home",
  libraryView: "tracks",
  nowPlayingBarStyle: "full",
  modalOpen: false,
  modalType: null,
  modalData: null,
  contextMenu: null,
  theme: "dark",
  accentColor: "#6366f1",
  fontSize: 14,
  searchOpen: false,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarWidth: (width) => set({ sidebarWidth: Math.max(180, Math.min(400, width)) }),
  setView: (view) => set({ currentView: view }),
  setLibraryView: (view) => set({ libraryView: view }),
  setNowPlayingBarStyle: (style) => set({ nowPlayingBarStyle: style }),
  openModal: (type, data) => set({ modalOpen: true, modalType: type, modalData: data ?? null }),
  closeModal: () => set({ modalOpen: false, modalType: null, modalData: null }),
  openContextMenu: (menu) => set({ contextMenu: menu }),
  closeContextMenu: () => set({ contextMenu: null }),
  setTheme: (theme) => set({ theme }),
  setAccentColor: (color) => set({ accentColor: color }),
  setFontSize: (size) => set({ fontSize: size }),
  setSearchOpen: (open) => set({ searchOpen: open }),
}));
