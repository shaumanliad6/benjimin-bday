export type FilterCategory = 'all' | 'fresh' | 'warm' | 'night' | 'budget';

export type CologneTag = Exclude<FilterCategory, 'all'>;

export type PaymentMethod = 'Venmo' | 'Cash';

export type DeliveryMethod = 'Local Pickup' | 'USPS Shipping';

export type OrderStatus = 'new' | 'confirmed' | 'ready' | 'completed' | 'cancelled';

export interface StoreConfig {
  brandName: string;
  smsPhone: string;
  smsDisplay: string;
  venmoHandle: string;
  instagramHandle: string;
  pickupNote: string;
  shippingCost: number;
  freeShippingMin: number;
}

export interface Cologne {
  id: string;
  house: string;
  name: string;
  price: number;
  inStock: boolean;
  featured: boolean;
  notesLine: string;
  summary: string;
  concentration: string;
  longevity: string;
  season: string;
  tags: CologneTag[];
  occasions: string[];
  pyramidTop: string;
  pyramidHeart: string;
  pyramidBase: string;
  imageUrl: string;
  sortOrder: number;
}

export interface CartItem {
  cologneId: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  itemsSummary: string;
  itemCount: number;
  totalDollars: number;
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  note: string;
  status: OrderStatus;
  operatorNote: string;
  createdAtMs: number;
}

export interface FilterOption {
  id: FilterCategory;
  label: string;
}

export const FILTER_OPTIONS: FilterOption[] = [
  { id: 'all', label: 'All 5 ml' },
  { id: 'fresh', label: 'Fresh & Citrus' },
  { id: 'warm', label: 'Sweet & Spiced' },
  { id: 'night', label: 'Date & Night Out' },
  { id: 'budget', label: 'Everyday Picks' },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; toneClass: string }
> = {
  new: {
    label: 'New',
    toneClass: 'text-light-primary bg-light-surface-variant',
  },
  confirmed: {
    label: 'Confirmed',
    toneClass: 'text-light-tertiary bg-light-surface-container',
  },
  ready: {
    label: 'Poured & Ready',
    toneClass: 'text-light-secondary bg-light-secondary-container',
  },
  completed: {
    label: 'Completed',
    toneClass: 'text-light-on-surface-variant bg-light-surface-container',
  },
  cancelled: {
    label: 'Cancelled',
    toneClass: 'text-light-error bg-light-error-container',
  },
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  brandName: 'Atelier Decants',
  smsPhone: '+15550148290',
  smsDisplay: '(555) 014-8290',
  venmoHandle: '@atelier-decants',
  instagramHandle: '@atelier.decants',
  pickupNote: 'Local pickup (same/next day)',
  shippingCost: 4,
  freeShippingMin: 3,
};

export const DEFAULT_COLOGNES: Cologne[] = [
  {
    id: 'sospiro-vibrato',
    house: 'Sospiro',
    name: 'Vibrato',
    price: 15,
    inStock: true,
    featured: true,
    notesLine: 'Grapefruit · Ginger · Iris & Musk',
    summary:
      'Sparkling Italian grapefruit and crisp ginger lifted by powdery iris and clean white musk. Long-lasting warm-weather signature.',
    concentration: 'Eau de Parfum',
    longevity: '8–10 hrs',
    season: 'Spring & Summer',
    tags: ['fresh'],
    occasions: ['Signature', 'Warm Weather'],
    pyramidTop: 'Italian Grapefruit, Bergamot, Magnolia, Jasmine',
    pyramidHeart: 'Crisp Ginger, Herbal Notes, Powdery Iris',
    pyramidBase: 'White Musk, Cedarwood, Amber, Patchouli',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrA7v4qIc4aLuGwCZWKXF-JRYt06vCWoc9g-SuPUNmxT27It68O8ael5DWxbsMJ16KMn1cvSGwNbdUfA2UXm9Ms8Q4uGocLyAzaxTLJvW5yVWSF0kYBJJivufAgo-Q7weQrzUVGoj7GwcEMM7naCSwwvz9ru_bgCwPCWRkHFV82YUeIHyjFt2nnc50Dg5a8Knp4-9ycThTZdY8NMdqeglKqhDf1Nu1tuXTEk3IZJIeYF9iKp1FEvl-KOFjI',
    sortOrder: 0,
  },
  {
    id: 'jpg-le-male-le-parfum',
    house: 'Jean Paul Gaultier',
    name: 'Le Mâle Le Parfum',
    price: 10,
    inStock: true,
    featured: false,
    notesLine: 'Cardamom · Lavender · Vanilla',
    summary:
      'Warm spiced cardamom opens into smooth lavender and powdery iris, drying down to a rich oriental vanilla base built for evening wear.',
    concentration: 'EDP Intense',
    longevity: '8–9 hrs',
    season: 'Fall, Winter & Nights',
    tags: ['warm', 'night'],
    occasions: ['Date Night', 'Evening'],
    pyramidTop: 'Spiced Cardamom',
    pyramidHeart: 'Lavender, Powdery Iris',
    pyramidBase: 'Vanilla, Oriental Notes, Soft Woods',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCavwobaSuq0UwS63dMmr9j8cy_kdECW28jFKyd_FFT_wyWkk6kLF07FIkG0pnSxJbGhtJbTkFFBT1YnMOOG84xHQyLZDlD8iGPq_2U5xKfX9G42Th6IQfjDBA8e7tTOKyp4gvQE0-6x82kpwsgbzbk32Z1C1I24VHEfd9SX_q4ldX_zcFvq0zXTLz8Fp3AEKZuEjSFT4sfrZQLeElAqvBLa6BNve9tAZ2rn_EwMkbH7FXgmAxH',
    sortOrder: 1,
  },
  {
    id: 'valentino-coral-fantasy',
    house: 'Valentino',
    name: 'Coral Fantasy',
    price: 10,
    inStock: true,
    featured: false,
    notesLine: 'Red Apple · Clary Sage · Tobacco',
    summary:
      'Crisp red apple sparks over aromatic clary sage and geranium before settling into a warm smoky tobacco leaf drydown.',
    concentration: 'Eau de Toilette',
    longevity: '7–8 hrs',
    season: 'All-Season',
    tags: ['warm', 'night'],
    occasions: ['Night Out', 'All-Season'],
    pyramidTop: 'Red Apple, Cardamom, Calabrian Bergamot',
    pyramidHeart: 'Clary Sage, Bourbon Geranium, Lavender',
    pyramidBase: 'Tobacco Leaf, Patchouli, Haitian Vetiver',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrB6JmBeLm2SBpxGNu9XRspsZI6hh_7xtljfg41xxSKx60aQnBolkQMeHGMzHlZVAMu65nocUSt0HjvkIl7vGvtB9ILuxP6Xb8NS2xut_AWIV0MgRAUHPtrDX4d1lQXm2kwViSgZJ22YU8Frw9zwJm4v86xoorO2qon8mzzrQFcsxnpB4BMGrtBmTrgPrxhYvC15xwTS1btamMPjl2bkzTacaCTjTqZI83YlX9f06tqdf5tRgP_kkH4a',
    sortOrder: 2,
  },
  {
    id: 'ysl-myslf-edp',
    house: 'Yves Saint Laurent',
    name: 'MYSLF EDP',
    price: 10,
    inStock: true,
    featured: false,
    notesLine: 'Bergamot · Orange Blossom · Woods',
    summary:
      'Bright Calabrian bergamot melts into clean Tunisian orange blossom and textured amber woods for an effortless daily signature.',
    concentration: 'Eau de Parfum',
    longevity: '7–8 hrs',
    season: 'Year-Round',
    tags: ['fresh'],
    occasions: ['Daily Wear', 'Office'],
    pyramidTop: 'Calabrian Bergamot, Green Bergamot',
    pyramidHeart: 'Tunisian Orange Blossom Absolute',
    pyramidBase: 'Indonesian Patchouli, Ambrofix Woods',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDVd2u-liVJl6WWDb5SF9LDA2EBqDOz15Zx3uvrCy8giIBaIV3nK2gmGkWd_gz2xh7nIroJtbptEs7Fi2eAEEuLKqpaJI94Hwdc0KiizoqYRDc7IXyeShDH2g8ghb7MwBosvyA_L6qGF_jj2pYP4sAm80TCcDuMDQVN1sWSmIVb3khkiaElEJFwVpBS8pHxi8fYBchzalxiG0GSjzUxBk_2t009MuetEL3a2lXPz7AmQKM7',
    sortOrder: 3,
  },
  {
    id: 'mancera-instant-crush',
    house: 'Mancera',
    name: 'Instant Crush',
    price: 10,
    inStock: true,
    featured: false,
    notesLine: 'Saffron · Amberwood · Vanilla',
    summary:
      'Radiant saffron and spicy ginger ignite luminous amberwood, Moroccan rose, and creamy Madagascar vanilla with commanding projection.',
    concentration: 'Eau de Parfum',
    longevity: '10+ hrs',
    season: 'Fall, Winter & Evenings',
    tags: ['warm', 'night'],
    occasions: ['Statement', 'Night Out'],
    pyramidTop: 'Saffron, Ginger, Sicilian Mandarin, Bergamot',
    pyramidHeart: 'Amberwood, Moroccan Rose, Egyptian Jasmine',
    pyramidBase: 'Madagascar Vanilla, White Musk, Sandalwood',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrA7YP4E2zczF_EkTZo9LxU7QA1YTPpQLn8zhM7ApHLWJ6nOq1aih_i4iyLXSVgioptjI-leNvhJPDHkNM5MZppsfjPxxBjdWtRP1X3ddO1hKqCQMugo1l0sCextnXqOHJSvKttW3OEyemcu-B_-YIdv7PTFghoRMet1M1X9r697k2cdWU07Np7QJGqDWo4qUgkNJypyeWXvpp_29Wv9_3uU_wEk2acPVB3TKjb2qwIFfvytCb9iJtM',
    sortOrder: 4,
  },
  {
    id: 'rasasi-hawas-ice',
    house: 'Rasasi',
    name: 'Hawas Ice',
    price: 5,
    inStock: true,
    featured: false,
    notesLine: 'Frozen Apple · Mint · Italian Lemon',
    summary:
      'Icy green apple, crisp mint, and zesty Italian lemon ride over aquatic plum and clean musk—built for hot days and casual wear.',
    concentration: 'Eau de Parfum',
    longevity: '8–9 hrs',
    season: 'Spring & Summer',
    tags: ['fresh', 'budget'],
    occasions: ['Summer', 'Gym & Casual'],
    pyramidTop: 'Frozen Apple, Italian Lemon, Bergamot, Star Anise',
    pyramidHeart: 'Plum, Orange Blossom, Cardamom',
    pyramidBase: 'White Musk, Amber, Driftwood, Moss',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDvyAyy38Bj0HAXiY6iMSmjSjLgMYT0SvELu6gkHHf3sGhN0tuWqTdXw4uvHHVWM6ACkXxH8U3G7iKLEQubaHc3wi08sFw_qpKwQgSaDZA8AlnerTT2U5SywiL_5km7v4xc2-c0ZqUyrqndB2HLHwVPva6CC6DB9wZoCC502-cguF00pAmZjnnUcGQ0gZbYxGWFigpIfkv9X5wsSdcJr7raQgU-HpiGxlAxu6GpK0lk65MX',
    sortOrder: 5,
  },
  {
    id: 'french-avenue-liquid-brun',
    house: 'French Avenue',
    name: 'Liquid Brun',
    price: 5,
    inStock: true,
    featured: false,
    notesLine: 'Cinnamon · Bourbon Vanilla · Praline',
    summary:
      'Comforting spiced cinnamon and orange blossom wrap around luscious Bourbon vanilla, warm praline, and soft guaiac wood.',
    concentration: 'Eau de Parfum',
    longevity: '8–10 hrs',
    season: 'Fall & Winter',
    tags: ['warm', 'budget'],
    occasions: ['Fall & Winter', 'Cozy'],
    pyramidTop: 'Cinnamon, Orange Blossom, Cardamom, Bergamot',
    pyramidHeart: 'Bourbon Vanilla, Elemi',
    pyramidBase: 'Praline, Ambroxan, Guaiac Wood, Musk',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCMB6KkAsu1ZRjojhYkAwRzRLcB2SrPOXXtHfXW-CL1DhzzJQ408Ji-pRukVP8hEJwswxElD7uHZAx0PIev8X-q2zI1L4-r5SpfQGTw3ySJYI0tjXGa3kZh1cCiEBXrx1qgXrmbHOGxn_YcU8zESXf1aKLyUyAP3EgnKfO1JW1NM6ffNjqmDB715hAh588Z0qcqCJC_WKxIV6jnafH9UdUujrdfbamYPuza3OcR6pjF_NoeZWDc',
    sortOrder: 6,
  },
];

export function makeOrderCode(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `AD-${num}`;
}

export function slugifyCologneId(house: string, name: string): string {
  const raw = `${house}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return raw || `cologne-${Date.now()}`;
}

export function cleanSmsNumber(raw: string): string {
  const trimmed = raw.trim();
  const stripped = trimmed.replace(/[^0-9+]/g, '');
  return stripped || '+15550148290';
}

export function getFallbackPalette(id: string) {
  const palettes = [
    { bg: '#E8EFEA', bottle: '#2D6B53', cap: '#C5A059', accent: '#97C9B5', text: '#1F4939' },
    { bg: '#EFEBE7', bottle: '#222120', cap: '#B89552', accent: '#D6B87A', text: '#2B2825' },
    { bg: '#F7E7E2', bottle: '#9E331E', cap: '#2E2B2A', accent: '#E38B74', text: '#6E2213' },
    { bg: '#EAEAE7', bottle: '#1B1C1E', cap: '#3A3B3E', accent: '#8D8E92', text: '#232426' },
    { bg: '#F4EFE1', bottle: '#BA9446', cap: '#2E261A', accent: '#E3C987', text: '#6A5120' },
    { bg: '#E6EFF3', bottle: '#2F6C86', cap: '#50646F', accent: '#90C4D9', text: '#1D495C' },
    { bg: '#EFE7E0', bottle: '#6D4329', cap: '#B38754', accent: '#C4956D', text: '#4B2D1B' },
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % palettes.length;
  }
  return palettes[Math.abs(hash) % palettes.length];
}
