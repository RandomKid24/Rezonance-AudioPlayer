import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function getTrackDisplayTitle(track: { title: string | null; file_name: string }): string {
  return track.title || track.file_name;
}

export function getTrackDisplayArtist(artist: string | null): string {
  return artist || "Unknown Artist";
}

export function getTrackDisplayAlbum(album: string | null): string {
  return album || "Unknown Album";
}
