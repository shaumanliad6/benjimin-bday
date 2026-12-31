import { Minus, Plus } from 'lucide-react';
import type { Cologne } from '../data/catalog';
import { useStore } from '../state/store';
import { DecantImage } from './DecantImage';
import { Modal } from './Modal';

interface DecantDetailModalProps {
  cologne: Cologne | null;
  onClose: () => void;
  onBuyViaSms: (cologne: Cologne) => void;
}

export function DecantDetailModal({
  cologne,
  onClose,
  onBuyViaSms,
}: DecantDetailModalProps) {
  const { setCartQuantity, getCartQuantity } = useStore();

  if (!cologne) return null;

  const qty = getCartQuantity(cologne.id);

  return (
    <Modal
      open={!!cologne}
      onClose={onClose}
      title={cologne.name}
      subtitle={`${cologne.house} · ${cologne.concentration} · 5 ml Atomizer`}
      maxWidthClass="max-w-2xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 bg-light-surface-container-low">
          <DecantImage cologne={cologne} className="w-full h-64 md:h-full object-cover" />
        </div>

        <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-mono-lg text-light-on-surface tabular-nums font-semibold">
                ${cologne.price}{' '}
                <span className="text-mono-sm text-light-on-surface-variant font-normal">
                  / 5 ml (~70 sprays)
                </span>
              </span>
              <span
                className={`font-mono text-mono-sm ${
                  cologne.inStock ? 'text-light-secondary' : 'text-light-error'
                }`}
              >
                {cologne.inStock ? 'In Stock' : 'Sold Out'}
              </span>
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant">
              {cologne.summary}
            </p>

            {(cologne.pyramidTop || cologne.pyramidHeart || cologne.pyramidBase) && (
              <div className="border-t border-light-outline-variant pt-4 flex flex-col gap-2 text-body-md">
                {cologne.pyramidTop && (
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-light-on-surface-variant font-label text-label-md">
                      Top Notes
                    </span>
                    <span className="col-span-2 text-light-on-surface text-right">
                      {cologne.pyramidTop}
                    </span>
                  </div>
                )}
                {cologne.pyramidHeart && (
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-light-on-surface-variant font-label text-label-md">
                      Heart Notes
                    </span>
                    <span className="col-span-2 text-light-on-surface text-right">
                      {cologne.pyramidHeart}
                    </span>
                  </div>
                )}
                {cologne.pyramidBase && (
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-light-on-surface-variant font-label text-label-md">
                      Base Notes
                    </span>
                    <span className="col-span-2 text-light-on-surface text-right">
                      {cologne.pyramidBase}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-light-outline-variant pt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              <span>{cologne.longevity}</span>
              <span aria-hidden="true">·</span>
              <span>{cologne.season}</span>
              <span aria-hidden="true">·</span>
              <span>{cologne.occasions.join(', ')}</span>
            </div>
          </div>

          <footer className="border-t border-light-outline-variant pt-4 flex items-center justify-between gap-3">
            {!cologne.inStock ? (
              <span className="font-body text-body-md text-light-on-surface-variant">
                Currently out of stock. Check back soon.
              </span>
            ) : (
              <>
                {qty > 0 ? (
                  <div className="inline-flex items-center rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setCartQuantity(cologne.id, qty - 1)}
                      aria-label={`Decrease ${cologne.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-body-md font-semibold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCartQuantity(cologne.id, qty + 1)}
                      aria-label={`Increase ${cologne.name}`}
                      className="w-9 h-9 inline-flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    Pay with Cash or Venmo
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBuyViaSms(cologne);
                  }}
                  className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap cursor-pointer"
                >
                  Buy via SMS · ${cologne.price}
                </button>
              </>
            )}
          </footer>
        </div>
      </div>
    </Modal>
  );
}
