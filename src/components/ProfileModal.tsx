import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { validateProfileInput } from '../utils/gameEngine';

interface ProfileModalProps {
  open: boolean;
  initialName: string;
  initialNum: number;
  onClose: () => void;
  onSave: (name: string, num: number) => void;
}

export function ProfileModal({
  open,
  initialName,
  initialNum,
  onClose,
  onSave,
}: ProfileModalProps) {
  const [nameInput, setNameInput] = useState(initialName);
  const [numInput, setNumInput] = useState(String(initialNum));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNameInput(initialName);
      setNumInput(String(initialNum));
      setError(null);
    }
  }, [open, initialName, initialNum]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateProfileInput(nameInput, numInput);
    if (!res.valid) {
      setError(res.error);
      return;
    }
    onSave(res.name, res.num);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121C25] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="profile-modal-title" className="font-display text-2xl font-bold text-white">
            Customize Striker Jersey
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="player-name-input" className="block text-xs font-semibold text-slate-300">
              Player Name
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={16}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g., Leo, Alex, Striker"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#0B1218] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="jersey-num-input" className="block text-xs font-semibold text-slate-300">
              Jersey Number (1–99)
            </label>
            <input
              id="jersey-num-input"
              type="number"
              min={1}
              max={99}
              value={numInput}
              onChange={(e) => setNumInput(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#0B1218] px-3.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-lg border border-white/15 bg-[#172430] px-4 text-xs font-semibold text-slate-200 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-lg bg-emerald-500 px-5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ResetConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({ open, onCancel, onConfirm }: ResetConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#121C25] p-6 shadow-2xl">
        <h2 id="reset-modal-title" className="font-display text-2xl font-bold text-white">
          Reset Season Progress?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          This clears all goals, XP, badges, mastered questions, and your VAR Film Room queue. Your striker profile resets to defaults.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center rounded-lg border border-white/15 bg-[#172430] px-4 text-xs font-semibold text-slate-200 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 items-center rounded-lg bg-rose-500 px-5 text-xs font-semibold text-white hover:bg-rose-400"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
