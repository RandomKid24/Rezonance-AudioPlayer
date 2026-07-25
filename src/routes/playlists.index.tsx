import { createFileRoute } from "@tanstack/react-router";
import { Music } from "lucide-react";

function PlaylistsIndex() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 text-center p-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-md bg-surface border border-border-default text-text-tertiary">
        <Music className="h-8 w-8" />
      </div>
      <p className="text-sm font-semibold text-text-secondary">
        Select a playlist to start listening
      </p>
    </div>
  );
}

export const Route = createFileRoute("/playlists/")({
  component: PlaylistsIndex,
});
