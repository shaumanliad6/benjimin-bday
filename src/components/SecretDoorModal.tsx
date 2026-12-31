import { useState, type FormEvent } from 'react';
import { Gift, KeyRound } from 'lucide-react';
import { useStore } from '../state/store';
import { Modal } from './Modal';

interface SecretDoorModalProps {
  open: boolean;
  onClose: () => void;
  onOperatorUnlocked: () => void;
}

export function SecretDoorModal({ open, onClose, onOperatorUnlocked }: SecretDoorModalProps) {
  const { unlockOperator, claimFinderCredit, finderCredit, finderCreditUsed } = useStore();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setPassword('');
    setError(null);
    onClose();
  };

  const handleUnlock = (event: FormEvent) => {
    event.preventDefault();
    if (unlockOperator(password)) {
      setPassword('');
      setError(null);
      onOperatorUnlocked();
    } else {
      setError('That is not the operator password.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="You found the drop."
      subtitle="Most people scroll right past it."
    >
      <div className="p-6 flex flex-col gap-6">
        <section aria-labelledby="finder-credit-heading" className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
            <h3
              id="finder-credit-heading"
              className="font-label text-label-lg text-light-on-surface uppercase tracking-wider"
            >
              Finder&apos;s credit
            </h3>
          </div>

          {finderCredit ? (
            <div className="rounded border border-light-primary bg-light-surface-container-low p-4 flex flex-col gap-1">
              <p className="font-body text-body-md text-light-on-surface">
                {`$${finderCredit.amount} off your next order is saved to your bag.`}
              </p>
              <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                Code <strong className="text-light-primary">{finderCredit.code}</strong> is added
                to your SMS automatically.
              </p>
            </div>
          ) : finderCreditUsed ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              You already used your finder&apos;s credit on a past order. Nice eyes, though.
            </p>
          ) : (
            <>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Customers who find this spot get a one-time credit on their next decant order.
              </p>
              <button
                type="button"
                onClick={() => claimFinderCredit()}
                className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg cursor-pointer"
              >
                <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                Claim my credit
              </button>
            </>
          )}
        </section>

        <section
          aria-labelledby="operator-door-heading"
          className="flex flex-col gap-3 border-t border-light-outline-variant pt-5"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-light-on-surface-variant shrink-0" aria-hidden="true" />
            <h3
              id="operator-door-heading"
              className="font-label text-label-lg text-light-on-surface uppercase tracking-wider"
            >
              Operator
            </h3>
          </div>
          <form onSubmit={handleUnlock} className="flex flex-col gap-2">
            <label htmlFor="operator-password" className="font-label text-label-md text-light-on-surface-variant">
              Password
            </label>
            <div className="flex items-center gap-2">
              <input
                id="operator-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'operator-password-error' : undefined}
                className="flex-1 min-w-0 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-body-md px-3 py-2 focus:outline-none focus:border-light-primary"
              />
              <button
                type="submit"
                disabled={password.length === 0}
                className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-lg disabled:opacity-50 cursor-pointer"
              >
                Enter
              </button>
            </div>
            {error && (
              <p id="operator-password-error" role="alert" className="font-label text-label-md text-light-error">
                {error}
              </p>
            )}
          </form>
        </section>
      </div>
    </Modal>
  );
}
