import { useState } from "react";
import { Music } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useUIStore } from "@/stores/ui-store";
import { usePlaylistStore } from "@/stores/playlist-store";

export function CreatePlaylistModal() {
  const modalOpen = useUIStore((s) => s.modalOpen);
  const modalType = useUIStore((s) => s.modalType);
  const closeModal = useUIStore((s) => s.closeModal);
  const createPlaylist = usePlaylistStore((s) => s.createPlaylist);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const isOpen = modalOpen && modalType === "createPlaylist";

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCreating(true);
    try {
      const id = await createPlaylist(trimmed, description.trim() || undefined);
      if (id != null) {
        setName("");
        setDescription("");
        closeModal();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleClose = () => {
    if (!creating) {
      setName("");
      setDescription("");
      closeModal();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create Playlist"
      description="Create a new custom playlist for your music tracks."
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-md bg-base border border-border-default text-text-tertiary">
            <Music className="h-6 w-6" />
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-semibold text-text-primary">Playlist Name</label>
            <Input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="e.g. Favorite Chill Beats"
              autoFocus
              className="w-full"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-text-primary">
            Description <span className="text-text-tertiary font-normal">(optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add an optional playlist description..."
            rows={3}
            className="w-full resize-none rounded-md border border-border-default bg-base px-3 py-2 text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent transition-colors"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3">
          <Button variant="secondary" size="sm" onClick={handleClose} disabled={creating}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleCreate} disabled={!name.trim()} isLoading={creating}>
            Create Playlist
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default CreatePlaylistModal;
