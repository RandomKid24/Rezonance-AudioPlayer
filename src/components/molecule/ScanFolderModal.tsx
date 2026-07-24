import { useCallback, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useLibraryStore } from "@/stores/library-store";
import { useUIStore } from "@/stores/ui-store";
import { open } from "@tauri-apps/plugin-dialog";
import * as api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FolderOpen, ArrowRight, Loader2 } from "lucide-react";

export function ScanFolderModal() {
  const modalOpen = useUIStore((s) => s.modalOpen);
  const modalType = useUIStore((s) => s.modalType);
  const closeModal = useUIStore((s) => s.closeModal);
  const scanFolderStore = useLibraryStore((s) => s.scanFolder);
  const trackCount = useLibraryStore((s) => s.trackCount);

  const isOpen = modalOpen && modalType === "scanFolder";

  const [folderPath, setFolderPath] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  const navigate = useNavigate();

  const handleChooseFolder = useCallback(async () => {
    setIsChoosing(true);
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Select Music Folder",
      });
      if (selected && typeof selected === "string") {
        setFolderPath(selected);
      }
    } catch (err) {
      console.error("Failed to open folder dialog:", err);
    } finally {
      setIsChoosing(false);
    }
  }, []);

  const handleScan = useCallback(async () => {
    if (!folderPath.trim()) return;
    setIsScanning(true);
    try {
      await api.libraryScan(folderPath.trim());
      await scanFolderStore(folderPath.trim());
      if (trackCount === 0) {
        await navigate({ to: "/library" });
      }
      closeModal();
    } catch (err) {
      console.error("Scan failed:", err);
      alert(`Scan failed: ${err}`);
    } finally {
      setIsScanning(false);
    }
  }, [folderPath, closeModal, navigate, scanFolderStore, trackCount]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title="Add Music Folder"
      description="Choose a folder to scan for audio files. Supported formats: mp3, wav, flac, ogg, opus."
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-text-primary">
            Folder Path
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={folderPath}
              onChange={(e) => setFolderPath(e.target.value)}
              placeholder="/path/to/music/folder"
              className="flex-1 rounded-md border border-border-default bg-base px-3 h-9 text-xs text-text-primary placeholder:text-text-tertiary transition-colors focus:border-accent outline-none"
            />
            <Button
              onClick={handleChooseFolder}
              disabled={isChoosing}
              variant="secondary"
              size="sm"
            >
              <FolderOpen className="mr-1.5 h-4 w-4" />
              {isChoosing ? "Choosing..." : "Browse"}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-md bg-surface px-4 py-3 text-xs text-text-secondary">
          <div className="h-2 w-2 rounded-full bg-accent" />
          Scans recursively, skips duplicates, extracts metadata
        </div>

        {isScanning && (
          <div className="flex items-center gap-3 rounded-md bg-accent/10 border border-accent/20 px-4 py-3 text-xs text-accent">
            <Loader2 className="h-4 w-4 animate-spin" />
            Scanning folder for music files...
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-end gap-3">
        <Button variant="ghost" size="sm" onClick={closeModal} disabled={isScanning}>
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={handleScan}
          disabled={!folderPath.trim() || isScanning}
        >
          {isScanning ? (
            <>
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              Start Scanning
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </Modal>
  );
}

export default ScanFolderModal;
