import {
  createFileRoute,
  Link,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLibraryStore } from "@/stores/library-store";

function LibraryLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const search = useLibraryStore((s) => s.search);

  const tabs = [
    { label: t("nav.allSongs"), to: "/library/tracks" },
    { label: t("nav.artists"), to: "/library/artists" },
    { label: t("nav.albums"), to: "/library/albums" },
    { label: t("nav.genres"), to: "/library/genres" },
    { label: t("nav.favorites"), to: "/library/favorites" },
    { label: t("nav.recentlyPlayed"), to: "/library/recently-played" },
    { label: t("nav.mostPlayed"), to: "/library/most-played" },
  ];

  return (
    <div className="flex h-full flex-col bg-[#0c0c0e]">
      {/* Top Header Section */}
      <div className="flex flex-col gap-4 px-8 pt-7 pb-4">
        {/* Title & Search Bar */}
        <div className="flex items-center justify-between gap-6">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t("library.title")}
          </h1>
          
          <div className="relative w-72">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => search(e.target.value)}
              placeholder={t("library.searchPlaceholder")}
              className="w-full rounded-xl border border-white/[0.06] bg-[#14141c] h-9 pl-9 pr-8 text-xs text-white placeholder:text-zinc-500 transition-all focus:border-indigo-500/50 outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => search("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sub Navigation Pill Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 scrollbar-none">
          {tabs.map((tab) => {
            const active = location.pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "whitespace-nowrap px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 border",
                  active
                    ? "bg-indigo-600/20 border-indigo-500/30 text-indigo-300 font-bold shadow-sm"
                    : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5",
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
}

export const Route = createFileRoute("/library")({
  component: LibraryLayout,
});
