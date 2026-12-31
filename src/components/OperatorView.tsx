import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Database,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  cleanSmsNumber,
  type Cologne,
  type CologneTag,
  type OrderRecord,
  type OrderStatus,
  type StoreConfig,
} from '../data/catalog';
import { OPERATOR_EMAIL } from '../firebase';
import { useStore } from '../state/store';
import { DecantImage } from './DecantImage';
import { Modal } from './Modal';

type OperatorTab = 'orders' | 'colognes' | 'settings';

const ALL_TAGS: { id: CologneTag; label: string }[] = [
  { id: 'fresh', label: 'Fresh & Citrus' },
  { id: 'warm', label: 'Sweet & Spiced' },
  { id: 'night', label: 'Date & Night Out' },
  { id: 'budget', label: 'Everyday Pick' },
];

const EMPTY_COLOGNE_FORM = {
  id: '' as string | undefined,
  house: '',
  name: '',
  price: 10,
  inStock: true,
  featured: false,
  notesLine: '',
  summary: '',
  concentration: 'Eau de Parfum',
  longevity: '8–9 hrs',
  season: 'All-Season',
  tags: ['fresh'] as CologneTag[],
  occasionsText: 'Daily Wear, Evening',
  pyramidTop: '',
  pyramidHeart: '',
  pyramidBase: '',
  imageUrl: '',
  sortOrder: 10,
};

function formatOrderTime(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function OperatorView() {
  const {
    authReady,
    user,
    isOperator,
    signInOperator,
    signOutOperator,
    colognes,
    catalogFromCloud,
    storeConfig,
    orders,
    ordersLoading,
    seedCatalogToCloud,
    saveStoreConfig,
    saveCologne,
    toggleCologneStock,
    deleteCologne,
    updateOrder,
    deleteOrder,
  } = useStore();

  const [tab, setTab] = useState<OperatorTab>('orders');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Sync / Seeding state
  const [seeding, setSeeding] = useState(false);

  // Orders filter & inline note drafts
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);

  // Cologne editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [formState, setFormState] = useState(EMPTY_COLOGNE_FORM);
  const [savingCologne, setSavingCologne] = useState(false);
  const [confirmDeleteCologneId, setConfirmDeleteCologneId] = useState<string | null>(null);

  // Store Settings form
  const [configDraft, setConfigDraft] = useState<StoreConfig>(storeConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  useEffect(() => {
    setConfigDraft(storeConfig);
  }, [storeConfig]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInOperator();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    try {
      await seedCatalogToCloud();
    } finally {
      setSeeding(false);
    }
  };

  const openNewCologneModal = () => {
    setFormState({
      ...EMPTY_COLOGNE_FORM,
      id: undefined,
      sortOrder: colognes.length,
    });
    setEditorOpen(true);
  };

  const openEditCologneModal = (cologne: Cologne) => {
    setFormState({
      id: cologne.id,
      house: cologne.house,
      name: cologne.name,
      price: cologne.price,
      inStock: cologne.inStock,
      featured: cologne.featured,
      notesLine: cologne.notesLine,
      summary: cologne.summary,
      concentration: cologne.concentration,
      longevity: cologne.longevity,
      season: cologne.season,
      tags: cologne.tags,
      occasionsText: cologne.occasions.join(', '),
      pyramidTop: cologne.pyramidTop,
      pyramidHeart: cologne.pyramidHeart,
      pyramidBase: cologne.pyramidBase,
      imageUrl: cologne.imageUrl,
      sortOrder: cologne.sortOrder,
    });
    setEditorOpen(true);
  };

  const handleToggleTag = (tag: CologneTag) => {
    setFormState((prev) => {
      const exists = prev.tags.includes(tag);
      if (exists && prev.tags.length === 1) return prev;
      return {
        ...prev,
        tags: exists ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
      };
    });
  };

  const handleSaveCologne = async (e: FormEvent) => {
    e.preventDefault();
    if (!formState.house.trim() || !formState.name.trim()) return;
    setSavingCologne(true);
    try {
      // If cloud catalog hasn't been initialized yet, seed defaults first so edits preserve all colognes
      if (!catalogFromCloud) {
        await seedCatalogToCloud();
      }
      const occasions = formState.occasionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveCologne({
        id: formState.id,
        house: formState.house,
        name: formState.name,
        price: Number(formState.price),
        inStock: formState.inStock,
        featured: formState.featured,
        notesLine: formState.notesLine || 'Fresh Notes',
        summary: formState.summary || '5 ml glass spray atomizer.',
        concentration: formState.concentration || 'Eau de Parfum',
        longevity: formState.longevity || '7–8 hrs',
        season: formState.season || 'All-Season',
        tags: formState.tags,
        occasions: occasions.length > 0 ? occasions : ['Daily Wear'],
        pyramidTop: formState.pyramidTop,
        pyramidHeart: formState.pyramidHeart,
        pyramidBase: formState.pyramidBase,
        imageUrl: formState.imageUrl,
        sortOrder: Number(formState.sortOrder) || 0,
      });
      setEditorOpen(false);
    } finally {
      setSavingCologne(false);
    }
  };

  const handleToggleStock = async (cologne: Cologne) => {
    if (!catalogFromCloud) {
      await seedCatalogToCloud();
    }
    await toggleCologneStock(cologne);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await saveStoreConfig({
        ...configDraft,
        smsPhone: cleanSmsNumber(configDraft.smsPhone || configDraft.smsDisplay),
      });
      setConfigSaved(true);
      window.setTimeout(() => setConfigSaved(false), 3000);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleOrderStatusChange = async (order: OrderRecord, nextStatus: OrderStatus) => {
    const noteToSave = noteDrafts[order.id] ?? order.operatorNote;
    await updateOrder(order.id, nextStatus, noteToSave);
  };

  const handleSaveOrderNote = async (order: OrderRecord) => {
    const noteToSave = noteDrafts[order.id] ?? order.operatorNote;
    if (noteToSave === order.operatorNote) return;
    await updateOrder(order.id, order.status, noteToSave);
  };

  // Loading auth state
  if (!authReady) {
    return (
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="font-mono text-mono-sm text-light-on-surface-variant">
          Checking operator session…
        </p>
      </main>
    );
  }

  // Gate: Not signed in or not authorized operator
  if (!isOperator) {
    return (
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 flex items-center justify-center">
        <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-8 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded bg-light-surface-variant text-light-primary flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Operator Sign In
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Manage colognes, SMS number, and incoming orders.
              </p>
            </div>
          </div>

          {user && !isOperator && (
            <div className="rounded border border-light-error bg-light-error-container text-light-on-error-container p-3.5 text-body-md flex flex-col gap-2">
              <p>
                Signed in as <strong>{user.email}</strong>, which is not authorized as the store
                operator ({OPERATOR_EMAIL}).
              </p>
              <button
                type="button"
                onClick={() => void signOutOperator()}
                className="self-start underline font-label text-label-md cursor-pointer"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          {authError && (
            <p className="font-body text-body-md text-light-error">{authError}</p>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? 'Opening Google Sign-In…' : 'Sign in with Google'}
          </button>

          <p className="font-mono text-mono-sm text-light-on-surface-variant">
            Authorized operator: {OPERATOR_EMAIL}
          </p>
        </div>
      </main>
    );
  }

  // Authorized Operator Dashboard
  const newCount = orders.filter((o) => o.status === 'new').length;
  const activeCount = orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'ready'
  ).length;
  const completedRevenue = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + o.totalDollars, 0);

  const visibleOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col gap-7">
      {/* Top Operator Bar */}
      <section className="pb-6 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-mono-sm text-light-secondary">
            Operator Mode · {user?.email}
          </p>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mt-1">
            Store Operations
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void signOutOperator()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-md whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* First-time Cloud Sync Helper */}
      {!catalogFromCloud && (
        <section className="bg-light-surface-container-low border border-light-primary rounded p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">
                Sync starter colognes to Firestore
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Your database is ready. Click once to publish the 7 starter colognes and SMS
                settings to live cloud storage.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedCloud}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'Syncing…' : 'Sync Live Catalog'}
          </button>
        </section>
      )}

      {/* Compact KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">New SMS Orders</p>
          <p className="font-mono text-headline-md text-light-primary tabular-nums mt-1">
            {newCount}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">In Progress</p>
          <p className="font-mono text-headline-md text-light-on-surface tabular-nums mt-1">
            {activeCount}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">
            Colognes In Stock
          </p>
          <p className="font-mono text-headline-md text-light-secondary tabular-nums mt-1">
            {colognes.filter((c) => c.inStock).length}/{colognes.length}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-4">
          <p className="font-label text-label-md text-light-on-surface-variant">
            Completed Sales
          </p>
          <p className="font-mono text-headline-md text-light-on-surface tabular-nums mt-1">
            ${completedRevenue}
          </p>
        </div>
      </section>

      {/* Operator Tabs */}
      <div
        role="tablist"
        aria-label="Operator sections"
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
      >
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'colognes', label: `Colognes (${colognes.length})` },
            { id: 'settings', label: 'SMS & Store Settings' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded font-label text-label-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: INCOMING ORDERS */}
      {tab === 'orders' && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'new', label: 'New' },
                  { id: 'confirmed', label: 'Confirmed' },
                  { id: 'ready', label: 'Poured & Ready' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'cancelled', label: 'Cancelled' },
                ] as const
              ).map((f) => {
                const active = orderFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOrderFilter(f.id)}
                    className={`px-3 py-1.5 rounded-full border font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {ordersLoading ? (
            <p className="font-mono text-mono-sm text-light-on-surface-variant py-6">
              Loading orders…
            </p>
          ) : visibleOrders.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-10 text-center">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                No orders in this queue yet
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                When a customer taps &ldquo;Send SMS&rdquo; on the storefront, their order appears
                here instantly.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {visibleOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                const replyMessage = `Hi${
                  order.customerName ? ` ${order.customerName}` : ''
                }! Your ${storeConfig.brandName} order ${order.orderCode} (${
                  order.itemsSummary
                }) is ${
                  order.status === 'ready'
                    ? 'poured and ready for handoff'
                    : 'received and confirmed'
                }. Total: $${order.totalDollars} (${order.paymentMethod}).`;
                const replySmsHref = order.customerPhone
                  ? `sms:${cleanSmsNumber(order.customerPhone)}?&body=${encodeURIComponent(
                      replyMessage
                    )}`
                  : null;

                const draftNote = noteDrafts[order.id] ?? order.operatorNote;

                return (
                  <li
                    key={order.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-5 flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-title-md text-light-on-surface font-semibold tabular-nums">
                            {order.orderCode}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded font-label text-label-md ${meta.toneClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {formatOrderTime(order.createdAtMs)}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-light-on-surface mt-1.5">
                          <strong>{order.customerName || 'Walk-in / SMS Guest'}</strong>
                          {order.customerPhone ? ` · ${order.customerPhone}` : ''} ·{' '}
                          {order.paymentMethod} · {order.deliveryMethod}
                        </p>
                      </div>

                      <span className="font-mono text-mono-lg text-light-primary font-semibold tabular-nums">
                        ${order.totalDollars}
                      </span>
                    </div>

                    <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3.5 flex flex-col gap-1">
                      <p className="font-body text-body-md text-light-on-surface">
                        {order.itemsSummary}
                      </p>
                      {order.note && (
                        <p className="font-mono text-mono-sm text-light-on-surface-variant">
                          Customer note: {order.note}
                        </p>
                      )}
                    </div>

                    {/* Status Workflow & Operator Note */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          ['new', 'confirmed', 'ready', 'completed', 'cancelled'] as const
                        ).map((st) => {
                          const isCurrent = order.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => void handleOrderStatusChange(order, st)}
                              className={`px-3 py-1.5 rounded border font-label text-label-md transition-colors whitespace-nowrap cursor-pointer ${
                                isCurrent
                                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                                  : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                              }`}
                            >
                              {ORDER_STATUS_META[st].label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        {replySmsHref && (
                          <a
                            href={replySmsHref}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-md whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Text Customer</span>
                          </a>
                        )}

                        {confirmDeleteOrderId === order.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                void deleteOrder(order.id);
                                setConfirmDeleteOrderId(null);
                              }}
                              className="px-2.5 py-1.5 rounded bg-light-error text-light-on-error font-label text-label-md cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteOrderId(null)}
                              className="px-2.5 py-1.5 rounded border border-light-outline-variant font-label text-label-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrderId(order.id)}
                            aria-label={`Delete order ${order.orderCode}`}
                            className="p-2 rounded border border-light-outline-variant text-light-outline hover:text-light-error cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={240}
                        value={draftNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        onBlur={() => void handleSaveOrderNote(order)}
                        placeholder="Add private operator note (e.g. Venmo received, meets at 6pm)…"
                        className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md px-3 py-1.5 focus:outline-none focus:border-light-primary"
                      />
                      {draftNote !== order.operatorNote && (
                        <button
                          type="button"
                          onClick={() => void handleSaveOrderNote(order)}
                          className="px-3 py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-md cursor-pointer whitespace-nowrap"
                        >
                          Save Note
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* TAB 2: COLOGNES INVENTORY */}
      {tab === 'colognes' && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Toggle stock, change prices, or add new 5 ml colognes. Changes appear live for
              customers immediately.
            </p>
            <button
              type="button"
              onClick={openNewCologneModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Add Cologne</span>
            </button>
          </div>

          <ul className="divide-y divide-light-outline-variant bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden">
            {colognes.map((col) => (
              <li
                key={col.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-16 rounded overflow-hidden bg-light-surface-container-low border border-light-outline-variant shrink-0">
                    <DecantImage cologne={col} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-label text-label-md text-light-primary uppercase tracking-wider">
                        {col.house}
                      </span>
                      {col.featured && (
                        <span className="font-mono text-mono-sm text-light-secondary">
                          · Featured Spotlight
                        </span>
                      )}
                    </div>
                    <p className="font-headline text-headline-sm text-light-on-surface truncate">
                      {col.name}
                    </p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      ${col.price} · 5 ml · {col.notesLine}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleStock(col)}
                    className={`px-3.5 py-1.5 rounded border font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
                      col.inStock
                        ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant'
                    }`}
                  >
                    {col.inStock ? 'In Stock' : 'Sold Out'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditCologneModal(col)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-md cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteCologneId === col.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void deleteCologne(col.id);
                          setConfirmDeleteCologneId(null);
                        }}
                        className="px-2.5 py-1.5 rounded bg-light-error text-light-on-error font-label text-label-md cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCologneId(null)}
                        className="px-2.5 py-1.5 rounded border border-light-outline-variant font-label text-label-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCologneId(col.id)}
                      aria-label={`Delete ${col.name}`}
                      className="p-2 rounded border border-light-outline-variant text-light-outline hover:text-light-error cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* TAB 3: SMS & STORE SETTINGS */}
      {tab === 'settings' && (
        <section className="max-w-2xl">
          <form
            onSubmit={handleSaveSettings}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-6 sm:p-8 flex flex-col gap-5"
          >
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                SMS &amp; Storefront Settings
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Set the exact phone number that receives customer SMS orders, plus your Venmo
                handle and shipping rules.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label htmlFor="cfg-brand" className="font-label text-label-md">
                  Store Name
                </label>
                <input
                  id="cfg-brand"
                  type="text"
                  required
                  maxLength={60}
                  value={configDraft.brandName}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, brandName: e.target.value }))
                  }
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-body text-body-md focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cfg-sms" className="font-label text-label-md">
                  Your SMS Phone Number
                </label>
                <input
                  id="cfg-sms"
                  type="tel"
                  required
                  maxLength={30}
                  value={configDraft.smsDisplay}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({
                      ...prev,
                      smsDisplay: e.target.value,
                      smsPhone: cleanSmsNumber(e.target.value),
                    }))
                  }
                  placeholder="(555) 234-5678"
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-mono text-body-md tabular-nums focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cfg-venmo" className="font-label text-label-md">
                  Venmo Handle
                </label>
                <input
                  id="cfg-venmo"
                  type="text"
                  maxLength={50}
                  value={configDraft.venmoHandle}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, venmoHandle: e.target.value }))
                  }
                  placeholder="@your-venmo"
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-body text-body-md focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cfg-ig" className="font-label text-label-md">
                  Instagram Handle
                </label>
                <input
                  id="cfg-ig"
                  type="text"
                  maxLength={50}
                  value={configDraft.instagramHandle}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, instagramHandle: e.target.value }))
                  }
                  placeholder="@your.ig"
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-body text-body-md focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cfg-pickup" className="font-label text-label-md">
                  Pickup Note
                </label>
                <input
                  id="cfg-pickup"
                  type="text"
                  maxLength={120}
                  value={configDraft.pickupNote}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, pickupNote: e.target.value }))
                  }
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-body text-body-md focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cfg-ship-cost" className="font-label text-label-md">
                  USPS Shipping Fee ($)
                </label>
                <input
                  id="cfg-ship-cost"
                  type="number"
                  min={0}
                  max={50}
                  value={configDraft.shippingCost}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({
                      ...prev,
                      shippingCost: Number(e.target.value),
                    }))
                  }
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-mono text-body-md tabular-nums focus:outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="cfg-free-min" className="font-label text-label-md">
                  Free Shipping Bottle Count
                </label>
                <input
                  id="cfg-free-min"
                  type="number"
                  min={0}
                  max={20}
                  value={configDraft.freeShippingMin}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({
                      ...prev,
                      freeShippingMin: Number(e.target.value),
                    }))
                  }
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-mono text-body-md tabular-nums focus:outline-none focus:border-light-primary"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-light-outline-variant flex items-center justify-between gap-4">
              {configSaved ? (
                <span className="font-label text-label-md text-light-secondary inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Saved live for all customers.
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg disabled:opacity-60 cursor-pointer"
              >
                {savingConfig ? 'Saving…' : 'Save Store Settings'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Add / Edit Cologne Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={formState.id ? `Edit ${formState.name}` : 'Add New 5 ml Cologne'}
        subtitle="Changes publish directly to the live storefront."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveCologne} className="p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="col-house" className="font-label text-label-md">
                House / Brand
              </label>
              <input
                id="col-house"
                type="text"
                required
                maxLength={60}
                value={formState.house}
                onChange={(e) => setFormState((p) => ({ ...p, house: e.target.value }))}
                placeholder="e.g. Parfums de Marly"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="col-name" className="font-label text-label-md">
                Fragrance Name
              </label>
              <input
                id="col-name"
                type="text"
                required
                maxLength={80}
                value={formState.name}
                onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Layton"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="col-price" className="font-label text-label-md">
                5 ml Price ($)
              </label>
              <input
                id="col-price"
                type="number"
                required
                min={1}
                max={200}
                value={formState.price}
                onChange={(e) => setFormState((p) => ({ ...p, price: Number(e.target.value) }))}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-body-md tabular-nums focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="col-longevity" className="font-label text-label-md">
                Longevity
              </label>
              <input
                id="col-longevity"
                type="text"
                maxLength={40}
                value={formState.longevity}
                onChange={(e) => setFormState((p) => ({ ...p, longevity: e.target.value }))}
                placeholder="8–10 hrs"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2">
              <label htmlFor="col-notes" className="font-label text-label-md">
                Short Key Notes Line
              </label>
              <input
                id="col-notes"
                type="text"
                required
                maxLength={140}
                value={formState.notesLine}
                onChange={(e) => setFormState((p) => ({ ...p, notesLine: e.target.value }))}
                placeholder="Apple · Cardamom · Vanilla"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2">
              <label htmlFor="col-summary" className="font-label text-label-md">
                Description
              </label>
              <textarea
                id="col-summary"
                rows={2}
                required
                maxLength={400}
                value={formState.summary}
                onChange={(e) => setFormState((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Short scent description shown in the notes view…"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2">
              <label htmlFor="col-img" className="font-label text-label-md">
                Photo URL (optional — custom bottle illustration shown if blank)
              </label>
              <input
                id="col-img"
                type="url"
                maxLength={600}
                value={formState.imageUrl}
                onChange={(e) => setFormState((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://..."
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Filter Categories</span>
              <div className="flex flex-wrap gap-2">
                {ALL_TAGS.map((t) => {
                  const active = formState.tags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleToggleTag(t.id)}
                      className={`px-3 py-1 rounded-full border font-label text-label-md cursor-pointer ${
                        active
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-6 sm:col-span-2 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer font-body text-body-md">
                <input
                  type="checkbox"
                  checked={formState.inStock}
                  onChange={(e) => setFormState((p) => ({ ...p, inStock: e.target.checked }))}
                  className="w-4 h-4 accent-light-primary"
                />
                <span>In Stock</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer font-body text-body-md">
                <input
                  type="checkbox"
                  checked={formState.featured}
                  onChange={(e) => setFormState((p) => ({ ...p, featured: e.target.checked }))}
                  className="w-4 h-4 accent-light-primary"
                />
                <span>Featured Spotlight</span>
              </label>
            </div>
          </div>

          <footer className="pt-4 border-t border-light-outline-variant flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingCologne}
              className="px-5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg disabled:opacity-60 cursor-pointer"
            >
              {savingCologne ? 'Saving…' : 'Save Cologne'}
            </button>
          </footer>
        </form>
      </Modal>
    </main>
  );
}
