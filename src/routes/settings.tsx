import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import {
  Globe,
  Play,
  Library,
  Headphones,
  Wifi,
  Palette,
  Shield,
  Keyboard,
  RotateCcw,
  Save,
  Check,
  Sparkles,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/stores/settings-store";
import { useUIStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import i18n from "@/lib/i18n";
import type { Settings } from "@/types";

function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      min={min}
      max={max}
      step={step}
      className="w-24 h-9 text-xs font-semibold"
    />
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  placeholder?: string;
}) {
  return (
    <Input
      type="text"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      placeholder={placeholder}
      className="w-64 h-9 text-xs"
    />
  );
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-indigo-500/10 last:border-0">
      <div className="flex flex-col gap-0.5 pr-6">
        <span className="text-sm font-bold text-white">{label}</span>
        {description && <span className="text-xs text-zinc-400">{description}</span>}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">{children}</div>
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#14141d] border border-indigo-500/15 p-5 shadow-lg shadow-black/40 mb-5">
      {/* Header */}
      <div className="flex items-center gap-3.5 border-b border-indigo-500/15 pb-3.5 mb-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div>
          <h2 className="text-base font-bold tracking-tight text-white">{title}</h2>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {/* Content rows */}
      <div className="divide-y divide-indigo-500/10">{children}</div>
    </div>
  );
}

function SettingsPage() {
  const { t } = useTranslation();
  const settings = useSettingsStore((s) => s.settings);
  const setPartial = useSettingsStore((s) => s.setPartial);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const resetSettings = useSettingsStore((s) => s.resetSettings);
  const loadSettings = useSettingsStore((s) => s.loadSettings);

  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    i18n.changeLanguage(settings.general.language);
  }, [settings.general.language]);

  const setNowPlayingBarStyle = useUIStore((s) => s.setNowPlayingBarStyle);

  useEffect(() => {
    setNowPlayingBarStyle(settings.ui.now_playing_bar_style as "full" | "compact" | "hidden");
  }, [settings.ui.now_playing_bar_style, setNowPlayingBarStyle]);

  const handleSave = () => {
    updateSettings(settings);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleReset = () => {
    resetSettings();
  };

  const updateGeneral = <K extends keyof Settings["general"]>(
    key: K,
    value: Settings["general"][K],
  ) => {
    setPartial("general", { ...settings.general, [key]: value });
  };
  const updatePlayback = <K extends keyof Settings["playback"]>(
    key: K,
    value: Settings["playback"][K],
  ) => {
    setPartial("playback", { ...settings.playback, [key]: value });
  };
  const updateLibrary = <K extends keyof Settings["library"]>(
    key: K,
    value: Settings["library"][K],
  ) => {
    setPartial("library", { ...settings.library, [key]: value });
  };
  const updateAudio = <K extends keyof Settings["audio"]>(key: K, value: Settings["audio"][K]) => {
    setPartial("audio", { ...settings.audio, [key]: value });
  };
  const updateNetwork = <K extends keyof Settings["network"]>(
    key: K,
    value: Settings["network"][K],
  ) => {
    setPartial("network", { ...settings.network, [key]: value });
  };
  const updateUI = <K extends keyof Settings["ui"]>(key: K, value: Settings["ui"][K]) => {
    setPartial("ui", { ...settings.ui, [key]: value });
  };
  const updatePrivacy = <K extends keyof Settings["privacy"]>(
    key: K,
    value: Settings["privacy"][K],
  ) => {
    setPartial("privacy", { ...settings.privacy, [key]: value });
  };

  return (
    <div className="flex h-full flex-col bg-[#0c0c0e]">
      {/* Header (Dark Indigo Border) */}
      <div className="flex items-center justify-between border-b border-indigo-500/15 px-8 py-6 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">{t("settings.title")}</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Configure application language and audio options
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Button onClick={handleReset} variant="secondary" size="sm">
            <RotateCcw className="h-3.5 w-3.5" />
            {t("settings.reset")}
          </Button>
          <Button
            onClick={handleSave}
            variant="primary"
            size="sm"
            className={cn(
              "transition-all duration-200",
              savedSuccess && "bg-emerald-600 shadow-emerald-600/30 border-emerald-500",
            )}
          >
            {savedSuccess ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Saved Changes</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>{t("common.save")}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Settings Scroll View (Dark Indigo Card Theme) */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* GENERAL */}
          <SectionCard
            icon={Globe}
            title={t("settings.general")}
            subtitle="Application language and startup behavior"
          >
            <SettingRow label={t("settings.language")} description="Select display language">
              <Select
                value={settings.general.language}
                onChange={(v) => updateGeneral("language", v)}
                options={[
                  { label: "English", value: "en" },
                  { label: "Japanese", value: "ja" },
                  { label: "Hindi", value: "hi" },
                ]}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.startOnLogin")}
              description="Start application on system login"
            >
              <Toggle
                checked={settings.general.start_on_login}
                onChange={(v) => updateGeneral("start_on_login", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.minimizeToTray")}
              description="Minimize app window to system tray"
            >
              <Toggle
                checked={settings.general.minimize_to_tray}
                onChange={(v) => updateGeneral("minimize_to_tray", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.closeToTray")}
              description="Keep music playing in background when window is closed"
            >
              <Toggle
                checked={settings.general.close_to_tray}
                onChange={(v) => updateGeneral("close_to_tray", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.checkUpdates")}
              description="Automatically check for software updates"
            >
              <Toggle
                checked={settings.general.check_updates}
                onChange={(v) => updateGeneral("check_updates", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.portableMode")}
              description="Store settings in application folder"
            >
              <Toggle
                checked={settings.general.portable_mode}
                onChange={(v) => updateGeneral("portable_mode", v)}
              />
            </SettingRow>
          </SectionCard>

          {/* PLAYBACK */}
          <SectionCard
            icon={Play}
            title={t("settings.playback")}
            subtitle="Crossfade, gapless, and replay gain options"
          >
            <SettingRow
              label={t("settings.crossfade")}
              description="Smooth transition between tracks"
            >
              <Toggle
                checked={settings.playback.crossfade_enabled}
                onChange={(v) => updatePlayback("crossfade_enabled", v)}
              />
            </SettingRow>
            {settings.playback.crossfade_enabled && (
              <SettingRow
                label={t("settings.crossfadeDuration")}
                description="Crossfade duration in seconds"
              >
                <NumberInput
                  value={settings.playback.crossfade_duration}
                  onChange={(v) => updatePlayback("crossfade_duration", v)}
                  min={1}
                  max={30}
                  step={0.5}
                />
              </SettingRow>
            )}
            <SettingRow
              label={t("settings.gaplessPlayback")}
              description="Eliminate silence between album tracks"
            >
              <Toggle
                checked={settings.playback.gapless_playback}
                onChange={(v) => updatePlayback("gapless_playback", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.replayGain")}
              description="Balance track volume metadata"
            >
              <Toggle
                checked={settings.playback.replay_gain_enabled}
                onChange={(v) => updatePlayback("replay_gain_enabled", v)}
              />
            </SettingRow>
            {settings.playback.replay_gain_enabled && (
              <>
                <SettingRow label={t("settings.replayGainMode")}>
                  <Select
                    value={settings.playback.replay_gain_mode}
                    onChange={(v) => updatePlayback("replay_gain_mode", v)}
                    options={[
                      { label: "Track Mode", value: "track" },
                      { label: "Album Mode", value: "album" },
                      { label: "Automatic", value: "auto" },
                    ]}
                  />
                </SettingRow>
                <SettingRow label={t("settings.replayGainPreamp")}>
                  <NumberInput
                    value={settings.playback.replay_gain_preamp}
                    onChange={(v) => updatePlayback("replay_gain_preamp", v)}
                    min={-20}
                    max={20}
                    step={0.5}
                  />
                </SettingRow>
              </>
            )}
          </SectionCard>

          {/* AUDIO */}
          <SectionCard
            icon={Headphones}
            title={t("settings.audio")}
            subtitle="Sample rates, output format, and DSP filters"
          >
            <SettingRow label={t("settings.outputFormat")} description="Audio output decoding mode">
              <Select
                value={settings.audio.output_format}
                onChange={(v) => updateAudio("output_format", v)}
                options={[
                  { label: "Automatic", value: "automatic" },
                  { label: "PCM High Precision", value: "pcm" },
                  { label: "Direct Passthrough", value: "passthrough" },
                ]}
              />
            </SettingRow>
            <SettingRow label={t("settings.sampleRate")} description="Output sample frequency">
              <Select
                value={String(settings.audio.sample_rate)}
                onChange={(v) => updateAudio("sample_rate", Number(v))}
                options={[
                  { label: "44.1 kHz (CD Quality)", value: "44100" },
                  { label: "48.0 kHz (Studio)", value: "48000" },
                  { label: "96.0 kHz (Hi-Res Lossless)", value: "96000" },
                  { label: "192.0 kHz (Master)", value: "192000" },
                ]}
              />
            </SettingRow>
            <SettingRow label={t("settings.channels")} description="Speaker layout configuration">
              <Select
                value={settings.audio.channels}
                onChange={(v) => updateAudio("channels", v)}
                options={[
                  { label: "Stereo (2.0)", value: "stereo" },
                  { label: "Mono (1.0)", value: "mono" },
                  { label: "Surround (5.1)", value: "surround" },
                ]}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.enableEq")}
              description="Enable active frequency equalizer"
            >
              <Toggle
                checked={settings.audio.enable_eq}
                onChange={(v) => updateAudio("enable_eq", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.enableReverb")}
              description="Enable environmental reverb"
            >
              <Toggle
                checked={settings.audio.enable_reverb}
                onChange={(v) => updateAudio("enable_reverb", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.enableCompressor")}
              description="Enable dynamic range compression"
            >
              <Toggle
                checked={settings.audio.enable_compressor}
                onChange={(v) => updateAudio("enable_compressor", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.volumeNormalize")}
              description="Normalize audio amplitude across library tracks"
            >
              <Toggle
                checked={settings.audio.volume_normalize}
                onChange={(v) => updateAudio("volume_normalize", v)}
              />
            </SettingRow>
          </SectionCard>

          {/* LIBRARY */}
          <SectionCard
            icon={Library}
            title={t("settings.library")}
            subtitle="Media folder scanning and auto-indexing"
          >
            <SettingRow
              label={t("settings.autoScan")}
              description="Scan music directories periodically"
            >
              <Toggle
                checked={settings.library.auto_scan}
                onChange={(v) => updateLibrary("auto_scan", v)}
              />
            </SettingRow>
            <SettingRow label={t("settings.scanInterval")} description="Scan frequency in minutes">
              <NumberInput
                value={settings.library.scan_interval_minutes}
                onChange={(v) => updateLibrary("scan_interval_minutes", v)}
                min={5}
                max={1440}
                step={5}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.watchForChanges")}
              description="Instantly detect newly added files in music folders"
            >
              <Toggle
                checked={settings.library.watch_for_changes}
                onChange={(v) => updateLibrary("watch_for_changes", v)}
              />
            </SettingRow>
          </SectionCard>

          {/* UI APPEARANCE */}
          <SectionCard
            icon={Palette}
            title={t("settings.ui")}
            subtitle="Interface appearance and layout preferences"
          >
            <SettingRow label={t("settings.showSidebar")} description="Show navigation sidebar">
              <Toggle
                checked={settings.ui.show_sidebar}
                onChange={(v) => updateUI("show_sidebar", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.showAlbumArt")}
              description="Render cover artwork thumbnails in track lists"
            >
              <Toggle
                checked={settings.ui.show_album_art}
                onChange={(v) => updateUI("show_album_art", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.animationsEnabled")}
              description="Enable smooth UI layout transitions"
            >
              <Toggle
                checked={settings.ui.animations_enabled}
                onChange={(v) => updateUI("animations_enabled", v)}
              />
            </SettingRow>
          </SectionCard>

          {/* NETWORK */}
          <SectionCard
            icon={Wifi}
            title={t("settings.network")}
            subtitle="Proxy server and network streaming options"
          >
            <SettingRow
              label={t("settings.proxyEnabled")}
              description="Route traffic through HTTP proxy"
            >
              <Toggle
                checked={settings.network.proxy_enabled}
                onChange={(v) => updateNetwork("proxy_enabled", v)}
              />
            </SettingRow>
            {settings.network.proxy_enabled && (
              <SettingRow label={t("settings.proxyUrl")}>
                <TextInput
                  value={settings.network.proxy_url}
                  onChange={(v) => updateNetwork("proxy_url", v)}
                  placeholder="http://proxy:8080"
                />
              </SettingRow>
            )}
            <SettingRow
              label={t("settings.dlnaEnabled")}
              description="Enable DLNA UPnP local media sharing"
            >
              <Toggle
                checked={settings.network.dlna_enabled}
                onChange={(v) => updateNetwork("dlna_enabled", v)}
              />
            </SettingRow>
          </SectionCard>

          {/* PRIVACY */}
          <SectionCard
            icon={Shield}
            title={t("settings.privacy")}
            subtitle="Third-party integrations, scrobbling, and presence"
          >
            <SettingRow
              label={t("settings.lastfmScrobble")}
              description="Scrobble played tracks to Last.fm"
            >
              <Toggle
                checked={settings.privacy.lastfm_scrobble}
                onChange={(v) => updatePrivacy("lastfm_scrobble", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.crashReporting")}
              description="Send automated anonymous crash diagnostics"
            >
              <Toggle
                checked={settings.privacy.crash_reporting}
                onChange={(v) => updatePrivacy("crash_reporting", v)}
              />
            </SettingRow>
            <SettingRow
              label={t("settings.usageStatistics")}
              description="Send anonymous application performance stats"
            >
              <Toggle
                checked={settings.privacy.usage_statistics}
                onChange={(v) => updatePrivacy("usage_statistics", v)}
              />
            </SettingRow>
          </SectionCard>

          {/* SHORTCUTS */}
          <SectionCard
            icon={Keyboard}
            title={t("settings.shortcuts")}
            subtitle="Global and in-app hotkey bindings"
          >
            <div className="space-y-1 pt-1">
              {(
                [
                  ["app_play_pause", t("player.play") + " / " + t("player.pause")],
                  ["app_next", t("player.next")],
                  ["app_previous", t("player.previous")],
                  ["app_skip_forward", t("player.skipForward")],
                  ["app_skip_backward", t("player.skipBackward")],
                  ["app_volume_up", t("settings.volume") + " ↑"],
                  ["app_volume_down", t("settings.volume") + " ↓"],
                  ["app_mute", t("player.mute")],
                  ["app_search", t("library.searchPlaceholder")],
                  ["app_settings", t("settings.title")],
                  ["app_toggle_sidebar", t("settings.showSidebar")],
                  ["app_shuffle", t("player.shuffle")],
                  ["app_repeat", t("player.repeat")],
                  ["app_favorite", t("nav.favorites")],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 transition-colors hover:bg-white/[0.04]"
                >
                  <span className="text-xs font-semibold text-zinc-300">{label}</span>
                  <kbd className="rounded-lg border border-indigo-500/20 bg-[#121218] px-2.5 py-1 text-xs text-indigo-300 font-mono shadow-sm">
                    {(settings.shortcuts[key] ?? t("common.none")) as string}
                  </kbd>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* ABOUT & CHANGELOG */}
          <SectionCard
            icon={Info}
            title="About & Changelog"
            subtitle="Application information and release updates"
          >
            <SettingRow
              label="Rezonance Audio Player"
              description="Version 0.2.0 • High performance native audio player built with Tauri & MPV"
            >
              <Button
                variant="secondary"
                size="sm"
                onClick={() => useUIStore.getState().openModal("changelog")}
                className="gap-2"
              >
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                View What's New
              </Button>
            </SettingRow>
          </SectionCard>
        </div>

        <div className="h-12" />
      </div>
    </div>
  );
}

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});
