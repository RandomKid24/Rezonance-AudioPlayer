import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useUIStore } from "@/stores/ui-store";
import {
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Volume2,
  Palette,
  FolderOpen,
  Cpu,
  Database,
  Globe,
  Layers,
} from "lucide-react";

interface ChangelogRelease {
  version: string;
  date: string;
  badge?: string;
  sections: {
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    items: string[];
  }[];
}

const changelogData: ChangelogRelease[] = [
  {
    version: "v0.3.0",
    date: "July 25, 2026",
    badge: "Latest Release",
    sections: [
      {
        title: "Keyboard Shortcuts & Key Badges",
        icon: Zap,
        items: [
          "Fixed shortcut execution across all platforms (Cmd+Left/Right for 10s skip, Space, Cmd+Shift+Left/Right, Cmd+M, Cmd+F, Cmd+,).",
          "Built KeyBadge component with dual visual icons (⌘, ⌥, ⇧, ⌃, ␣, →, ←) and text labels.",
          "Prevented hotkeys from firing inside input fields and textareas.",
        ],
      },
      {
        title: "Fast Custom Tooltips & Dynamic Volume Scrubber",
        icon: Sparkles,
        items: [
          "Upgraded tooltips to 100ms response time with integrated shortcut badges.",
          "Added real-time 60fps thumb-tracking volume tooltip badge displaying exact volume percentage.",
        ],
      },
      {
        title: "macOS Window Management & System Tray",
        icon: Cpu,
        items: [
          "Fixed macOS window reopening after Cmd+W via Dock icon (RunEvent::Reopen) and System Tray click.",
          "Always-on system tray icon featuring crisp unpadded 32x32 Rezonance logo.",
          "System tray context menu with media playback controls (Show/Hide, Play/Pause, Next, Previous, Quit).",
          "Dynamic tray hover tooltip updating to 'Now Playing: Song Title - Artist'.",
        ],
      },
      {
        title: "UI & Glassmorphism Design Overhaul",
        icon: Palette,
        items: [
          "Overhauled Select dropdowns and ContextMenu to match design.md dark indigo glassmorphism specs.",
        ],
      },
    ],
  },
  {
    version: "v0.2.0",
    date: "July 25, 2026",
    sections: [
      {
        title: "Critical: Audio Playback Fixed",
        icon: Volume2,
        items: [
          "Fixed mpv audio output never initializing — volume/volume-max were set as pre-init options instead of post-init properties.",
          "Added explicit ao=coreaudio on macOS and ao=auto on other platforms.",
          "play_track now waits up to 500ms for audio output to open before setting volume.",
          "set_volume now uses mpv_set_property_string instead of mpv_command.",
        ],
      },
      {
        title: "mpv Configuration & Safety",
        icon: ShieldCheck,
        items: [
          "Added config=no to prevent user mpv.conf from overriding app settings.",
          "Added mpv internal log capture via MpvEvent::LogMessage for diagnostics.",
          "Added null-pointer guards in event parsing to prevent segfaults.",
        ],
      },
      {
        title: "Settings & Startup",
        icon: Zap,
        items: [
          "apply_settings now applies saved volume and mute state on app startup.",
          "Diagnostic output now distinguishes between volume unavailable and volume zero.",
        ],
      },
      {
        title: "Documentation & Polish",
        icon: Sparkles,
        items: [
          "Created CHANGELOG.md with full version history.",
          "Created ISSUES.md documenting all 12 technical issues and fixes.",
          "Enhanced README.md with Why Rezonance, Highlights, Troubleshooting, and cross-platform shortcuts.",
        ],
      },
    ],
  },
  {
    version: "v0.1.0",
    date: "July 24, 2026",
    sections: [
      {
        title: "Audio Engine & Volume Control",
        icon: Volume2,
        items: [
          "Complete silence at 0% volume with explicit libmpv mute property synchronization.",
          "Real-time continuous volume scaling and instant unmuting when dragging slider.",
          "Mouse wheel volume scrolling (±5% per tick) and keyboard arrow key navigation.",
          "Robust libmpv2 event loop safety with null-pointer dereference protections.",
        ],
      },
      {
        title: "Folder Browsing & Library",
        icon: FolderOpen,
        items: [
          "Native folder picker powered by @tauri-apps/plugin-dialog.",
          "Recursive audio scanning supporting MP3, WAV, FLAC, OGG, and OPUS formats.",
        ],
      },
      {
        title: "Design System & Rebranding",
        icon: Palette,
        items: [
          "Rebranded app to Rezonance.",
          "Custom dark backdrop-blur Popover Select dropdown components.",
          "300ms cubic-bezier animated sidebar collapse and expand with floating toggle.",
          "Eliminated stark white borders in favor of deep indigo dark glass aesthetic.",
          "Added interactive in-app Changelog modal and Settings page release hub.",
        ],
      },
      {
        title: "Performance & Stability",
        icon: Zap,
        items: [
          "Debounced volume IPC invocations to prevent audio thread flooding.",
          "Automated route fallbacks preventing blank screen crashes.",
        ],
      },
    ],
  },
  {
    version: "v0.0.9",
    date: "July 20, 2026",
    sections: [
      {
        title: "Native Backend & Audio Engine",
        icon: Cpu,
        items: [
          "Low-latency Rust audio engine binding over libmpv2 C FFI.",
          "Hardware-accelerated native audio playback routing.",
          "Asynchronous position polling and mpv event dispatch threads.",
        ],
      },
      {
        title: "Database & Metadata Persistence",
        icon: Database,
        items: [
          "Embedded SQLite database with Write-Ahead Logging (WAL) mode.",
          "Fast multi-threaded audio file scanner extracting ID3/Vorbis/FLAC tags.",
          "SQLite FTS5 full-text search index for sub-millisecond track searching.",
          "Playlist persistence and track favorite / rating tracking.",
        ],
      },
    ],
  },
  {
    version: "v0.0.1",
    date: "July 15, 2026",
    sections: [
      {
        title: "Initial Architecture & UI",
        icon: Layers,
        items: [
          "Tauri v2 + Vite + React 18 frontend framework foundation.",
          "TanStack Router client-side SPA routing system.",
          "Zustand global state management for player, library, playlists, and settings.",
        ],
      },
      {
        title: "Internationalization & Control",
        icon: Globe,
        items: [
          "i18next multi-language support (English, Japanese, Hindi).",
          "Now Playing player bar with Play, Pause, Next, Previous, Seek, Shuffle, and Repeat.",
          "Global keyboard shortcuts and IPC diagnostic endpoints.",
        ],
      },
    ],
  },
];

export function ChangelogModal() {
  const modalOpen = useUIStore((s) => s.modalOpen);
  const modalType = useUIStore((s) => s.modalType);
  const closeModal = useUIStore((s) => s.closeModal);

  const isOpen = modalOpen && modalType === "changelog";

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title="Rezonance Release History"
      description="Complete changelog from initial release to the latest version."
    >
      <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
        {changelogData.map((release) => (
          <div key={release.version} className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-indigo-500/15 pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="text-base font-bold text-white tracking-tight">
                  {release.version}
                </span>
                {release.badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-400 border border-indigo-500/20">
                    <Sparkles className="h-3 w-3" />
                    {release.badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-zinc-500">{release.date}</span>
            </div>

            <div className="space-y-3">
              {release.sections.map((section, idx) => {
                const SectionIcon = section.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/[0.06] bg-[#14141d] p-3.5 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
                      <SectionIcon className="h-4 w-4" />
                      <span>{section.title}</span>
                    </div>
                    <ul className="space-y-1.5 pl-1">
                      {section.items.map((item, itemIdx) => (
                        <li key={itemIdx} className="flex items-start gap-2 text-xs text-zinc-300">
                          <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500/70 flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>Rezonance v0.3.0 is up to date</span>
        </div>
        <Button size="sm" onClick={closeModal}>
          Close
        </Button>
      </div>
    </Modal>
  );
}

export default ChangelogModal;
