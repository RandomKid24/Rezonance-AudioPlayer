import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useUIStore } from "@/stores/ui-store";

export function ConfirmDeleteModal() {
  const modalOpen = useUIStore((s) => s.modalOpen);
  const modalType = useUIStore((s) => s.modalType);
  const modalData = useUIStore((s) => s.modalData);
  const closeModal = useUIStore((s) => s.closeModal);

  const isOpen = modalOpen && modalType === "confirmDelete";

  if (!isOpen) return null;

  const data = modalData as {
    type: string;
    id: number;
    name?: string;
    onConfirm?: () => void;
  } | null;

  if (!data) return null;

  const handleConfirm = () => {
    data.onConfirm?.();
    closeModal();
  };

  const label = data.type === "playlist" ? "playlist" : "item";

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title={`Delete ${label}`}
      description={
        data.name
          ? `Are you sure you want to delete "${data.name}"? This action cannot be undone.`
          : `Are you sure you want to delete this ${label}? This action cannot be undone.`
      }
      className="max-w-sm"
    >
      <div className="flex items-center gap-4 mb-6">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-danger/10 text-danger border border-danger/20">
          <AlertTriangle className="h-5 w-5" />
        </div>
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" size="sm" onClick={closeModal}>
          Cancel
        </Button>
        <Button variant="danger" size="sm" onClick={handleConfirm}>
          Delete
        </Button>
      </div>
    </Modal>
  );
}

export default ConfirmDeleteModal;
