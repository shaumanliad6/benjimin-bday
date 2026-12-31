import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop-enter bg-light-inverse-surface/45 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${maxWidthClass} bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded overflow-hidden shadow-xl modal-panel-enter max-h-[90vh] flex flex-col`}
      >
        <header className="flex items-start justify-between gap-4 p-6 border-b border-light-outline-variant shrink-0">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-sm text-light-on-surface leading-tight">
              {title}
            </h2>
            {subtitle && (
              <div className="font-body text-body-md text-light-on-surface-variant mt-1">
                {subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
