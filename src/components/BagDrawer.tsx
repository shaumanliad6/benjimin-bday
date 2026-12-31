import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  cleanSmsNumber,
  type DeliveryMethod,
  type PaymentMethod,
} from '../data/catalog';
import { applyFinderCredit, useStore, type SubmitOrderResult } from '../state/store';
import { DecantImage } from './DecantImage';

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function BagDrawer({ open, onClose }: BagDrawerProps) {
  const {
    colognes,
    storeConfig,
    cart,
    cartCount,
    cartSubtotal,
    setCartQuantity,
    removeFromCart,
    submitSmsOrder,
    finderCredit,
  } = useStore();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Venmo');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('Local Pickup');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedVenmo, setCopiedVenmo] = useState(false);
  const [sentOrder, setSentOrder] = useState<SubmitOrderResult | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setSentOrder(null);
      setSubmitError(null);
      setCopiedMsg(false);
    }
  }, [open]);

  if (!open) return null;

  const resolvedItems = cart
    .map((item) => {
      const cologne = colognes.find((c) => c.id === item.cologneId);
      return cologne && cologne.inStock ? { cologne, quantity: item.quantity } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const shippingCost =
    deliveryMethod === 'USPS Shipping' &&
    cartCount > 0 &&
    cartCount < storeConfig.freeShippingMin
      ? storeConfig.shippingCost
      : 0;

  const creditApplied = applyFinderCredit(cartSubtotal + shippingCost, finderCredit);
  const finalTotal = cartSubtotal + shippingCost - creditApplied;

  const previewLines = resolvedItems.map(
    ({ cologne, quantity }) =>
      `• ${quantity}x ${cologne.house} - ${cologne.name} (5 ml) $${cologne.price * quantity}`
  );

  const previewSmsBody =
    resolvedItems.length > 0
      ? [
          customerName.trim()
            ? `Hi ${storeConfig.brandName}! This is ${customerName.trim()}.`
            : `Hi ${storeConfig.brandName}!`,
          ...previewLines,
          ...(finderCredit && creditApplied > 0
            ? [`• Secret finder credit ${finderCredit.code}: -$${creditApplied}`]
            : []),
          `Total: $${finalTotal} · ${paymentMethod} · ${
            deliveryMethod === 'USPS Shipping'
              ? shippingCost === 0
                ? 'USPS Shipping (Free)'
                : `USPS Shipping (+$${shippingCost})`
              : 'Local Pickup'
          }`,
          ...(note.trim() ? [`Note: ${note.trim()}`] : []),
        ].join('\n')
      : '';

  const copyText = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore
      }
      document.body.removeChild(ta);
    }
    onDone();
  };

  const handleSendSmsOrder = async () => {
    if (resolvedItems.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await submitSmsOrder({
        customerName,
        customerPhone,
        paymentMethod,
        deliveryMethod,
        note,
      });
      if (result) {
        setSentOrder(result);
        // Trigger the native SMS app immediately on mobile/macOS
        window.location.href = result.smsHref;
      }
    } catch (err) {
      console.error(err);
      setSubmitError('Could not save order right now. You can still copy the SMS text below.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end modal-backdrop-enter bg-light-inverse-surface/45 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Send SMS Order"
        className="w-full max-w-md bg-light-surface-container-lowest text-light-on-surface border-l border-light-outline-variant h-full flex flex-col shadow-2xl modal-panel-enter"
      >
        <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-light-outline-variant shrink-0">
          <div>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              {sentOrder ? `Order ${sentOrder.orderCode} Ready` : 'Order via SMS'}
            </h2>
            <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {sentOrder
                ? `Logged for operator · Text ${storeConfig.smsDisplay}`
                : `Text to ${storeConfig.smsDisplay} · Cash or Venmo`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SMS checkout"
            className="w-10 h-10 inline-flex items-center justify-center rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
          {sentOrder ? (
            <div className="flex flex-col gap-4">
              <div className="bg-light-secondary-container text-light-on-secondary-container rounded p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-label text-label-md uppercase tracking-wider">
                    Order Sent to Operator Queue
                  </p>
                  <p className="font-body text-body-md mt-0.5">
                    Your Messages app should open automatically. If you&apos;re on desktop, copy
                    the text below or tap Open SMS.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  SMS Message ({storeConfig.smsDisplay})
                </span>
                <textarea
                  rows={5}
                  readOnly
                  value={sentOrder.smsBody}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-mono-sm p-3 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => copyText(sentOrder.smsBody, () => setCopiedMsg(true))}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-lg cursor-pointer"
                >
                  {copiedMsg ? (
                    <>
                      <Check className="w-4 h-4 text-light-secondary shrink-0" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>Copy Text</span>
                    </>
                  )}
                </button>
                <a
                  href={sentOrder.smsHref}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Open SMS</span>
                </a>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-lg cursor-pointer"
              >
                Back to Colognes
              </button>
            </div>
          ) : resolvedItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-4">
              <div className="w-14 h-14 rounded-full bg-light-surface-container text-light-primary flex items-center justify-center">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="max-w-xs flex flex-col gap-1.5">
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  No colognes selected yet
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Tap any cologne in the catalog to add a 5 ml atomizer, or text{' '}
                  {storeConfig.smsDisplay} directly.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg cursor-pointer"
                >
                  Browse Colognes
                </button>
                <a
                  href={`sms:${cleanSmsNumber(storeConfig.smsPhone)}`}
                  className="px-4 py-2.5 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-lg"
                >
                  Text Directly
                </a>
              </div>
            </div>
          ) : (
            <>
              {/* Selected Colognes */}
              <ul className="divide-y divide-light-outline-variant border-y border-light-outline-variant">
                {resolvedItems.map(({ cologne, quantity }) => (
                  <li key={cologne.id} className="py-3 flex items-center gap-3">
                    <div className="w-14 h-14 rounded overflow-hidden bg-light-surface-container-low shrink-0 border border-light-outline-variant">
                      <DecantImage cologne={cologne} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-label text-label-md text-light-primary uppercase tracking-wider truncate">
                        {cologne.house}
                      </p>
                      <p className="font-headline text-title-md text-light-on-surface truncate">
                        {cologne.name}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        5 ml · ${cologne.price} each
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="inline-flex items-center rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setCartQuantity(cologne.id, quantity - 1)}
                          aria-label={`Remove one ${cologne.name}`}
                          className="w-7 h-7 inline-flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-mono-sm tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCartQuantity(cologne.id, quantity + 1)}
                          aria-label={`Add one ${cologne.name}`}
                          className="w-7 h-7 inline-flex items-center justify-center hover:bg-light-surface-container cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(cologne.id)}
                        aria-label={`Remove ${cologne.name}`}
                        className="w-7 h-7 inline-flex items-center justify-center text-light-outline hover:text-light-error cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Payment & Handoff */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Pay with</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['Venmo', 'Cash'] as const).map((method) => {
                      const active = paymentMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPaymentMethod(method)}
                          className={`py-2 rounded border font-label text-label-md transition-colors cursor-pointer ${
                            active
                              ? 'border-light-primary bg-light-primary text-light-on-primary'
                              : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Handoff</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'Local Pickup', label: 'Pickup' },
                        { id: 'USPS Shipping', label: 'Ship' },
                      ] as const
                    ).map((opt) => {
                      const active = deliveryMethod === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDeliveryMethod(opt.id)}
                          className={`py-2 rounded border font-label text-label-md transition-colors cursor-pointer ${
                            active
                              ? 'border-light-primary bg-light-primary text-light-on-primary'
                              : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {paymentMethod === 'Venmo' && storeConfig.venmoHandle && (
                <div className="flex items-center justify-between text-mono-sm font-mono bg-light-surface-container-low border border-light-outline-variant rounded px-3.5 py-2">
                  <span className="text-light-on-surface-variant">
                    Venmo: <strong className="text-light-on-surface">{storeConfig.venmoHandle}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(storeConfig.venmoHandle, () => {
                        setCopiedVenmo(true);
                        window.setTimeout(() => setCopiedVenmo(false), 2000);
                      })
                    }
                    className="text-light-primary hover:underline cursor-pointer"
                  >
                    {copiedVenmo ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}

              {/* Customer quick details (optional) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="sms-name" className="font-label text-label-md text-light-on-surface">
                    Your Name
                  </label>
                  <input
                    id="sms-name"
                    type="text"
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Optional"
                    className="rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-light-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="sms-phone" className="font-label text-label-md text-light-on-surface">
                    Your Phone
                  </label>
                  <input
                    id="sms-phone"
                    type="tel"
                    maxLength={40}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Optional"
                    className="rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-body-md px-3 py-2 tabular-nums focus:outline-none focus:border-light-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sms-note" className="font-label text-label-md text-light-on-surface">
                  Pickup Time / Note
                </label>
                <input
                  id="sms-note"
                  type="text"
                  maxLength={240}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Free after 5pm today"
                  className="rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md px-3 py-2 focus:outline-none focus:border-light-primary"
                />
              </div>

              {/* SMS Preview */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  SMS Preview
                </span>
                <textarea
                  rows={4}
                  readOnly
                  value={previewSmsBody}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-mono-sm p-3 resize-none"
                />
                {submitError && (
                  <p className="font-label text-label-md text-light-error">{submitError}</p>
                )}
              </div>
            </>
          )}
        </div>

        {!sentOrder && resolvedItems.length > 0 && (
          <footer className="border-t border-light-outline-variant bg-light-surface-container-low px-6 py-4 flex flex-col gap-3 shrink-0">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <span className="font-label text-label-lg text-light-on-surface">Total</span>
                <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {cartCount} × 5 ml (~{cartCount * 70} sprays)
                  {shippingCost > 0 ? ` · +$${shippingCost} shipping` : ''}
                  {creditApplied > 0 ? ` · -$${creditApplied} finder credit` : ''}
                </p>
              </div>
              <span className="font-mono text-mono-lg text-light-on-surface font-semibold tabular-nums">
                ${finalTotal}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(previewSmsBody, () => setCopiedMsg(true))}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-md whitespace-nowrap cursor-pointer"
              >
                {copiedMsg ? (
                  <>
                    <Check className="w-4 h-4 text-light-secondary shrink-0" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSendSmsOrder}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg disabled:opacity-60 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{submitting ? 'Preparing SMS…' : `Send SMS · $${finalTotal}`}</span>
              </button>
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}
