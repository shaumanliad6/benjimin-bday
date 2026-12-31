import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_COLOGNES,
  DEFAULT_STORE_CONFIG,
  cleanSmsNumber,
  makeOrderCode,
  slugifyCologneId,
  type CartItem,
  type Cologne,
  type CologneTag,
  type DeliveryMethod,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type StoreConfig,
} from '../data/catalog';
import {
  OPERATOR_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  FINDER_CREDIT_DOLLARS,
  OPERATOR_PASSWORD,
  makeFinderCode,
  type FinderCredit,
} from '../data/secret';

const CART_STORAGE_KEY = 'atelierDecantsBag_v3';
const OPERATOR_UNLOCK_KEY = 'atelierOperatorUnlocked';
const FINDER_CREDIT_KEY = 'atelierFinderCredit';
const FINDER_CREDIT_USED_KEY = 'atelierFinderCreditUsed';

function loadOperatorUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem(OPERATOR_UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

function loadFinderCredit(): FinderCredit | null {
  try {
    const raw = window.localStorage.getItem(FINDER_CREDIT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.code === 'string' && typeof parsed?.amount === 'number') {
      return { code: parsed.code, amount: parsed.amount };
    }
    return null;
  } catch {
    return null;
  }
}

function hasUsedFinderCredit(): boolean {
  try {
    return window.localStorage.getItem(FINDER_CREDIT_USED_KEY) === '1';
  } catch {
    return false;
  }
}

export function applyFinderCredit(total: number, credit: FinderCredit | null): number {
  if (!credit) return 0;
  return Math.max(0, Math.min(credit.amount, total - 1));
}

export interface SubmitOrderInput {
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  note: string;
}

export interface SubmitOrderResult {
  orderCode: string;
  totalDollars: number;
  smsBody: string;
  smsHref: string;
}

interface StoreContextValue {
  // Auth / Operator
  authReady: boolean;
  user: User | null;
  isOperator: boolean;
  signInOperator: () => Promise<void>;
  signOutOperator: () => Promise<void>;
  operatorUnlocked: boolean;
  unlockOperator: (password: string) => boolean;
  lockOperator: () => void;

  // Secret finder credit
  finderCredit: FinderCredit | null;
  finderCreditUsed: boolean;
  claimFinderCredit: () => FinderCredit | null;

  // Live Catalog & Config
  colognes: Cologne[];
  catalogFromCloud: boolean;
  catalogLoading: boolean;
  storeConfig: StoreConfig;

  // Customer Bag
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (cologneId: string, quantity?: number) => void;
  setCartQuantity: (cologneId: string, quantity: number) => void;
  removeFromCart: (cologneId: string) => void;
  clearCart: () => void;
  getCartQuantity: (cologneId: string) => number;
  submitSmsOrder: (input: SubmitOrderInput) => Promise<SubmitOrderResult | null>;

  // Operator Actions
  orders: OrderRecord[];
  ordersLoading: boolean;
  seedCatalogToCloud: () => Promise<void>;
  saveStoreConfig: (next: StoreConfig) => Promise<void>;
  saveCologne: (cologne: Omit<Cologne, 'id'> & { id?: string }) => Promise<void>;
  toggleCologneStock: (cologne: Cologne) => Promise<void>;
  deleteCologne: (cologneId: string) => Promise<void>;
  updateOrder: (orderId: string, status: OrderStatus, operatorNote: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function normalizeTags(tags: string[]): CologneTag[] {
  const allowed: CologneTag[] = ['fresh', 'warm', 'night', 'budget'];
  const valid = tags.filter((t): t is CologneTag => allowed.includes(t as CologneTag)).slice(0, 4);
  return valid.length > 0 ? valid : ['fresh'];
}

function normalizeOccasions(occasions: string[]): string[] {
  const cleaned = occasions
    .map((o) => clampString(o, 40))
    .filter(Boolean)
    .slice(0, 4);
  return cleaned.length > 0 ? cleaned : ['Daily Wear'];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [cloudColognes, setCloudColognes] = useState<Cologne[] | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(loadSavedCart);
  const [operatorUnlocked, setOperatorUnlocked] = useState<boolean>(loadOperatorUnlocked);
  const [finderCredit, setFinderCredit] = useState<FinderCredit | null>(loadFinderCredit);
  const [finderCreditUsed, setFinderCreditUsed] = useState<boolean>(hasUsedFinderCredit);

  const isOperator = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === OPERATOR_EMAIL.toLowerCase()
  );

  // Persist customer bag locally
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Live public catalog subscription
  useEffect(() => {
    const q = query(
      collection(db, 'colognes'),
      orderBy('sortOrder', 'asc'),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setCloudColognes(null);
        } else {
          const list: Cologne[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              house: String(d.house ?? ''),
              name: String(d.name ?? ''),
              price: Number(d.price ?? 10),
              inStock: Boolean(d.inStock ?? true),
              featured: Boolean(d.featured ?? false),
              notesLine: String(d.notesLine ?? ''),
              summary: String(d.summary ?? ''),
              concentration: String(d.concentration ?? 'Eau de Parfum'),
              longevity: String(d.longevity ?? '7–8 hrs'),
              season: String(d.season ?? 'All-Season'),
              tags: normalizeTags(Array.isArray(d.tags) ? d.tags : ['fresh']),
              occasions: normalizeOccasions(Array.isArray(d.occasions) ? d.occasions : ['Daily Wear']),
              pyramidTop: String(d.pyramidTop ?? ''),
              pyramidHeart: String(d.pyramidHeart ?? ''),
              pyramidBase: String(d.pyramidBase ?? ''),
              imageUrl: String(d.imageUrl ?? ''),
              sortOrder: Number(d.sortOrder ?? 0),
            };
          });
          setCloudColognes(list);
        }
        setCatalogLoading(false);
      },
      (err) => {
        console.error('Failed to subscribe to colognes:', err);
        setCatalogLoading(false);
      }
    );
    return unsub;
  }, []);

  // Live public storeConfig subscription
  useEffect(() => {
    const ref = doc(db, 'storeConfig', 'public');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setStoreConfig({
          brandName: String(d.brandName || DEFAULT_STORE_CONFIG.brandName),
          smsPhone: String(d.smsPhone || DEFAULT_STORE_CONFIG.smsPhone),
          smsDisplay: String(d.smsDisplay || DEFAULT_STORE_CONFIG.smsDisplay),
          venmoHandle: String(d.venmoHandle ?? DEFAULT_STORE_CONFIG.venmoHandle),
          instagramHandle: String(d.instagramHandle ?? DEFAULT_STORE_CONFIG.instagramHandle),
          pickupNote: String(d.pickupNote ?? DEFAULT_STORE_CONFIG.pickupNote),
          shippingCost: Number(d.shippingCost ?? DEFAULT_STORE_CONFIG.shippingCost),
          freeShippingMin: Number(d.freeShippingMin ?? DEFAULT_STORE_CONFIG.freeShippingMin),
        });
      },
      (err) => {
        console.error('Failed to subscribe to storeConfig:', err);
      }
    );
    return unsub;
  }, []);

  // Operator-only live incoming orders subscription
  useEffect(() => {
    if (!authReady || !isOperator) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    const q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const nextOrders: OrderRecord[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const created = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
          return {
            id: docSnap.id,
            orderCode: String(d.orderCode ?? docSnap.id),
            customerName: String(d.customerName ?? ''),
            customerPhone: String(d.customerPhone ?? ''),
            itemsSummary: String(d.itemsSummary ?? ''),
            itemCount: Number(d.itemCount ?? 1),
            totalDollars: Number(d.totalDollars ?? 0),
            paymentMethod: d.paymentMethod === 'Cash' ? 'Cash' : 'Venmo',
            deliveryMethod:
              d.deliveryMethod === 'USPS Shipping' ? 'USPS Shipping' : 'Local Pickup',
            note: String(d.note ?? ''),
            status: (['new', 'confirmed', 'ready', 'completed', 'cancelled'].includes(d.status)
              ? d.status
              : 'new') as OrderStatus,
            operatorNote: String(d.operatorNote ?? ''),
            createdAtMs: created,
          };
        });
        setOrders(nextOrders);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );
    return unsub;
  }, [authReady, isOperator]);

  const colognes = cloudColognes ?? DEFAULT_COLOGNES;
  const catalogFromCloud = cloudColognes !== null;

  const cartTotals = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const item of cart) {
      const col = colognes.find((c) => c.id === item.cologneId);
      if (!col || !col.inStock || item.quantity <= 0) continue;
      count += item.quantity;
      subtotal += col.price * item.quantity;
    }
    return { count, subtotal };
  }, [cart, colognes]);

  const value = useMemo<StoreContextValue>(() => {
    return {
      authReady,
      user,
      isOperator,

      signInOperator: async () => {
        await signInWithPopup(auth, googleProvider);
      },

      signOutOperator: async () => {
        await signOut(auth);
      },

      operatorUnlocked,

      unlockOperator: (password) => {
        if (password !== OPERATOR_PASSWORD) return false;
        try {
          window.sessionStorage.setItem(OPERATOR_UNLOCK_KEY, '1');
        } catch {
          // Ignore storage errors
        }
        setOperatorUnlocked(true);
        return true;
      },

      lockOperator: () => {
        try {
          window.sessionStorage.removeItem(OPERATOR_UNLOCK_KEY);
        } catch {
          // Ignore storage errors
        }
        setOperatorUnlocked(false);
      },

      finderCredit,
      finderCreditUsed,

      claimFinderCredit: () => {
        if (finderCredit) return finderCredit;
        if (finderCreditUsed) return null;
        const next: FinderCredit = { code: makeFinderCode(), amount: FINDER_CREDIT_DOLLARS };
        try {
          window.localStorage.setItem(FINDER_CREDIT_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        setFinderCredit(next);
        return next;
      },

      colognes,
      catalogFromCloud,
      catalogLoading,
      storeConfig,

      cart,
      cartCount: cartTotals.count,
      cartSubtotal: cartTotals.subtotal,

      addToCart: (cologneId, quantity = 1) => {
        setCart((prev) => {
          const existing = prev.find((item) => item.cologneId === cologneId);
          if (existing) {
            return prev.map((item) =>
              item.cologneId === cologneId
                ? { ...item, quantity: Math.min(10, item.quantity + quantity) }
                : item
            );
          }
          return [...prev, { cologneId, quantity: Math.min(10, quantity) }];
        });
      },

      setCartQuantity: (cologneId, quantity) => {
        setCart((prev) => {
          if (quantity <= 0) {
            return prev.filter((item) => item.cologneId !== cologneId);
          }
          return prev.map((item) =>
            item.cologneId === cologneId
              ? { ...item, quantity: Math.min(10, quantity) }
              : item
          );
        });
      },

      removeFromCart: (cologneId) => {
        setCart((prev) => prev.filter((item) => item.cologneId !== cologneId));
      },

      clearCart: () => setCart([]),

      getCartQuantity: (cologneId) =>
        cart.find((item) => item.cologneId === cologneId)?.quantity ?? 0,

      submitSmsOrder: async (input) => {
        const lines: string[] = [];
        let itemCount = 0;
        let subtotal = 0;

        for (const item of cart) {
          const col = colognes.find((c) => c.id === item.cologneId);
          if (!col || !col.inStock || item.quantity <= 0) continue;
          lines.push(`${item.quantity}x ${col.house} - ${col.name} (5 ml) $${col.price * item.quantity}`);
          itemCount += item.quantity;
          subtotal += col.price * item.quantity;
        }

        if (itemCount === 0) return null;

        const shipping =
          input.deliveryMethod === 'USPS Shipping' &&
          itemCount < storeConfig.freeShippingMin
            ? storeConfig.shippingCost
            : 0;
        const creditApplied = applyFinderCredit(subtotal + shipping, finderCredit);
        const creditLine =
          finderCredit && creditApplied > 0
            ? `Secret finder credit ${finderCredit.code}: -$${creditApplied}`
            : '';
        const totalDollars = subtotal + shipping - creditApplied;
        const orderCode = makeOrderCode();
        const orderDocId = `${orderCode.toLowerCase()}-${Date.now()}`;
        const itemsSummary = clampString(lines.join(', '), 500);
        const customerName = clampString(input.customerName, 80);
        const customerPhone = clampString(input.customerPhone, 40);
        const customerNote = clampString(input.note, 240);
        const note = clampString(
          [creditLine, customerNote].filter(Boolean).join(' · '),
          240
        );

        const payload = {
          orderCode,
          customerName,
          customerPhone,
          itemsSummary,
          itemCount,
          totalDollars,
          paymentMethod: input.paymentMethod,
          deliveryMethod: input.deliveryMethod,
          note,
          status: 'new',
          operatorNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        try {
          await setDoc(doc(db, 'orders', orderDocId), payload);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `orders/${orderDocId}`);
        }

        const senderLine = customerName
          ? `Hi ${storeConfig.brandName}! This is ${customerName} (${orderCode}).`
          : `Hi ${storeConfig.brandName}! Order ${orderCode}:`;

        const deliveryLine =
          input.deliveryMethod === 'USPS Shipping'
            ? shipping === 0
              ? 'USPS Shipping (Free)'
              : `USPS Shipping (+$${shipping})`
            : 'Local Pickup';

        const smsParts = [
          senderLine,
          ...lines.map((l) => `• ${l}`),
          ...(creditLine ? [`• ${creditLine}`] : []),
          `Total: $${totalDollars} · ${input.paymentMethod} · ${deliveryLine}`,
        ];
        if (customerNote) smsParts.push(`Note: ${customerNote}`);

        const smsBody = smsParts.join('\n');
        const smsHref = `sms:${cleanSmsNumber(storeConfig.smsPhone)}?&body=${encodeURIComponent(
          smsBody
        )}`;

        setCart([]);

        if (creditApplied > 0) {
          try {
            window.localStorage.removeItem(FINDER_CREDIT_KEY);
            window.localStorage.setItem(FINDER_CREDIT_USED_KEY, '1');
          } catch {
            // Ignore storage errors
          }
          setFinderCredit(null);
          setFinderCreditUsed(true);
        }

        return {
          orderCode,
          totalDollars,
          smsBody,
          smsHref,
        };
      },

      orders,
      ordersLoading,

      seedCatalogToCloud: async () => {
        const batch = writeBatch(db);
        for (const col of DEFAULT_COLOGNES) {
          batch.set(doc(db, 'colognes', col.id), {
            house: clampString(col.house, 60),
            name: clampString(col.name, 80),
            price: col.price,
            inStock: col.inStock,
            featured: col.featured,
            notesLine: clampString(col.notesLine, 140),
            summary: clampString(col.summary, 400),
            concentration: clampString(col.concentration, 40),
            longevity: clampString(col.longevity, 40),
            season: clampString(col.season, 60),
            tags: normalizeTags(col.tags),
            occasions: normalizeOccasions(col.occasions),
            pyramidTop: clampString(col.pyramidTop, 160),
            pyramidHeart: clampString(col.pyramidHeart, 160),
            pyramidBase: clampString(col.pyramidBase, 160),
            imageUrl: clampString(col.imageUrl, 600),
            sortOrder: col.sortOrder,
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'storeConfig', 'public'), {
          brandName: clampString(storeConfig.brandName, 60),
          smsPhone: clampString(cleanSmsNumber(storeConfig.smsPhone), 30),
          smsDisplay: clampString(storeConfig.smsDisplay, 30),
          venmoHandle: clampString(storeConfig.venmoHandle, 50),
          instagramHandle: clampString(storeConfig.instagramHandle, 50),
          pickupNote: clampString(storeConfig.pickupNote, 120),
          shippingCost: Math.max(0, Math.min(50, Number(storeConfig.shippingCost) || 0)),
          freeShippingMin: Math.max(0, Math.min(20, Number(storeConfig.freeShippingMin) || 0)),
          updatedAt: serverTimestamp(),
        });

        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'colognes');
        }
      },

      saveStoreConfig: async (next) => {
        const sanitized = {
          brandName: clampString(next.brandName || 'Atelier Decants', 60),
          smsPhone: clampString(cleanSmsNumber(next.smsPhone), 30),
          smsDisplay: clampString(next.smsDisplay || next.smsPhone, 30),
          venmoHandle: clampString(next.venmoHandle, 50),
          instagramHandle: clampString(next.instagramHandle, 50),
          pickupNote: clampString(next.pickupNote, 120),
          shippingCost: Math.max(0, Math.min(50, Number(next.shippingCost) || 0)),
          freeShippingMin: Math.max(0, Math.min(20, Number(next.freeShippingMin) || 0)),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'storeConfig', 'public'), sanitized);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'storeConfig/public');
        }
      },

      saveCologne: async (cologne) => {
        const docId = cologne.id || slugifyCologneId(cologne.house, cologne.name);
        const payload = {
          house: clampString(cologne.house, 60),
          name: clampString(cologne.name, 80),
          price: Math.max(1, Math.min(200, Math.round(Number(cologne.price) || 10))),
          inStock: Boolean(cologne.inStock),
          featured: Boolean(cologne.featured),
          notesLine: clampString(cologne.notesLine || 'Fresh Notes', 140),
          summary: clampString(cologne.summary || '5 ml authentic glass atomizer decant.', 400),
          concentration: clampString(cologne.concentration || 'Eau de Parfum', 40),
          longevity: clampString(cologne.longevity || '7–8 hrs', 40),
          season: clampString(cologne.season || 'All-Season', 60),
          tags: normalizeTags(cologne.tags),
          occasions: normalizeOccasions(cologne.occasions),
          pyramidTop: clampString(cologne.pyramidTop, 160),
          pyramidHeart: clampString(cologne.pyramidHeart, 160),
          pyramidBase: clampString(cologne.pyramidBase, 160),
          imageUrl: clampString(cologne.imageUrl, 600),
          sortOrder: Math.max(0, Math.min(999, Math.round(Number(cologne.sortOrder) || 0))),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'colognes', docId), payload);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `colognes/${docId}`);
        }
      },

      toggleCologneStock: async (cologne) => {
        const payload = {
          house: clampString(cologne.house, 60),
          name: clampString(cologne.name, 80),
          price: Math.max(1, Math.min(200, Math.round(Number(cologne.price) || 10))),
          inStock: !cologne.inStock,
          featured: Boolean(cologne.featured),
          notesLine: clampString(cologne.notesLine || 'Fresh Notes', 140),
          summary: clampString(cologne.summary || '5 ml authentic glass atomizer decant.', 400),
          concentration: clampString(cologne.concentration || 'Eau de Parfum', 40),
          longevity: clampString(cologne.longevity || '7–8 hrs', 40),
          season: clampString(cologne.season || 'All-Season', 60),
          tags: normalizeTags(cologne.tags),
          occasions: normalizeOccasions(cologne.occasions),
          pyramidTop: clampString(cologne.pyramidTop, 160),
          pyramidHeart: clampString(cologne.pyramidHeart, 160),
          pyramidBase: clampString(cologne.pyramidBase, 160),
          imageUrl: clampString(cologne.imageUrl, 600),
          sortOrder: Math.max(0, Math.min(999, Math.round(Number(cologne.sortOrder) || 0))),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'colognes', cologne.id), payload);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `colognes/${cologne.id}`);
        }
      },

      deleteCologne: async (cologneId) => {
        try {
          await deleteDoc(doc(db, 'colognes', cologneId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `colognes/${cologneId}`);
        }
      },

      updateOrder: async (orderId, status, operatorNote) => {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status,
            operatorNote: clampString(operatorNote, 240),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
        }
      },

      deleteOrder: async (orderId) => {
        try {
          await deleteDoc(doc(db, 'orders', orderId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
        }
      },
    };
  }, [
    authReady,
    user,
    isOperator,
    operatorUnlocked,
    finderCredit,
    finderCreditUsed,
    colognes,
    catalogFromCloud,
    catalogLoading,
    storeConfig,
    cart,
    cartTotals,
    orders,
    ordersLoading,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
