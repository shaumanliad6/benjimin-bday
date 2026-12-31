import { useMemo, useState } from 'react';
import { Minus, Plus, Search, X } from 'lucide-react';
import {
  FILTER_OPTIONS,
  type Cologne,
  type CologneTag,
  type FilterCategory,
} from '../data/catalog';
import { useStore } from '../state/store';
import { DecantImage } from './DecantImage';

interface CatalogViewProps {
  onInspectCologne: (cologne: Cologne) => void;
  onQuickBuySms: (cologne: Cologne) => void;
  onAddedToBag: (cologne: Cologne) => void;
}

export function CatalogView({
  onInspectCologne,
  onQuickBuySms,
  onAddedToBag,
}: CatalogViewProps) {
  const {
    colognes,
    storeConfig,
    addToCart,
    setCartQuantity,
    getCartQuantity,
  } = useStore();

  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredColognes = useMemo(() => {
    return colognes.filter((item) => {
      const matchesCategory =
        activeFilter === 'all' || item.tags.includes(activeFilter as CologneTag);
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        item.house,
        item.name,
        item.notesLine,
        item.summary,
        item.season,
        item.concentration,
        ...item.occasions,
        item.pyramidTop,
        item.pyramidHeart,
        item.pyramidBase,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [colognes, activeFilter, normalizedQuery]);

  const showSpotlight =
    !normalizedQuery && filteredColognes.some((item) => item.featured);
  const featuredCologne = showSpotlight
    ? filteredColognes.find((item) => item.featured)
    : undefined;
  const collectionColognes = showSpotlight
    ? filteredColognes.filter((item) => item.id !== featuredCologne?.id)
    : filteredColognes;

  const handleAdd = (cologne: Cologne) => {
    if (!cologne.inStock) return;
    addToCart(cologne.id, 1);
    onAddedToBag(cologne);
  };

  const resetFilters = () => {
    setActiveFilter('all');
    setSearchQuery('');
  };

  const renderBuyControls = (cologne: Cologne, large = false) => {
    if (!cologne.inStock) {
      return (
        <span className="font-mono text-mono-sm text-light-on-surface-variant px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low whitespace-nowrap">
          Sold Out
        </span>
      );
    }

    const qty = getCartQuantity(cologne.id);

    if (qty > 0) {
      return (
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center rounded border border-light-primary bg-light-surface-container-lowest overflow-hidden"
            aria-label={`Quantity for ${cologne.name}`}
          >
            <button
              type="button"
              onClick={() => setCartQuantity(cologne.id, qty - 1)}
              aria-label={`Decrease quantity of ${cologne.name}`}
              className="w-9 h-9 inline-flex items-center justify-center text-light-primary hover:bg-light-surface-variant transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="min-w-8 text-center font-mono text-body-md font-semibold text-light-on-surface tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setCartQuantity(cologne.id, qty + 1)}
              aria-label={`Increase quantity of ${cologne.name}`}
              className="w-9 h-9 inline-flex items-center justify-center text-light-primary hover:bg-light-surface-variant transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onQuickBuySms(cologne)}
            className="px-3.5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-md whitespace-nowrap cursor-pointer"
          >
            SMS Now
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleAdd(cologne)}
          className="px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-md whitespace-nowrap cursor-pointer"
        >
          + Add
        </button>
        <button
          type="button"
          onClick={() => onQuickBuySms(cologne)}
          className={`inline-flex items-center justify-center bg-light-primary text-light-on-primary rounded border border-light-primary hover:bg-light-primary-container transition-colors font-label text-label-lg whitespace-nowrap cursor-pointer ${
            large ? 'px-5 py-2.5' : 'px-4 py-2'
          }`}
        >
          Buy · ${cologne.price}
        </button>
      </div>
    );
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col gap-8">
      {/* Editorial Intro */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-light-outline-variant">
        <div className="max-w-2xl flex flex-col gap-2.5">
          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
            Small-Batch 5 ml Cologne Decants
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            Hand-poured from authentic full bottles into 5 ml glass spray atomizers (~70 sprays).
            Pick your colognes and send a quick SMS to order — pay with Cash or Venmo.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1 font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
          <span className="text-light-secondary font-semibold">
            Cash or Venmo · Text {storeConfig.smsDisplay}
          </span>
          <span>
            {storeConfig.pickupNote}
            {storeConfig.freeShippingMin > 0
              ? ` · Free shipping on ${storeConfig.freeShippingMin}+ bottles`
              : ''}
          </span>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section aria-label="Filter colognes" className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Scent filters"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = activeFilter === option.id;
              const count =
                option.id === 'all'
                  ? colognes.length
                  : colognes.filter((d) => d.tags.includes(option.id as CologneTag)).length;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveFilter(option.id)}
                  className={`inline-flex items-center px-3.5 py-1.5 rounded-full border font-label text-label-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  {option.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cologne or note…"
              aria-label="Search colognes"
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md pl-9 pr-8 py-1.5 focus:outline-none focus:border-light-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-light-outline hover:text-light-on-surface cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            Showing {filteredColognes.length} of {colognes.length} colognes
          </p>
          {(activeFilter !== 'all' || normalizedQuery) && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Empty Search State */}
      {filteredColognes.length === 0 && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-10 text-center flex flex-col items-center gap-3">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            No colognes match that search
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
            Try searching for notes like vanilla, grapefruit, apple, or reset filters to view every
            5 ml bottle.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-1 px-5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-label-lg cursor-pointer"
          >
            Show All Colognes
          </button>
        </section>
      )}

      {/* Featured Spotlight */}
      {featuredCologne && (
        <section aria-label="Featured 5 ml cologne">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <button
              type="button"
              onClick={() => onInspectCologne(featuredCologne)}
              className="lg:col-span-6 bg-light-surface-container-low overflow-hidden text-left cursor-pointer group"
              aria-label={`View notes for ${featuredCologne.house} ${featuredCologne.name}`}
            >
              <DecantImage
                cologne={featuredCologne}
                className={`w-full h-72 lg:h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                  !featuredCologne.inStock ? 'opacity-60 grayscale-[30%]' : ''
                }`}
              />
            </button>

            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-label text-label-md text-light-on-surface-variant">
                    Featured Niche <span aria-hidden="true">·</span> 5 ml{' '}
                    <span aria-hidden="true">·</span> {featuredCologne.concentration}
                  </p>
                  <span className="font-mono text-mono-lg text-light-on-surface tabular-nums font-semibold">
                    ${featuredCologne.price}
                  </span>
                </div>

                <div>
                  <p className="font-label text-label-md text-light-primary uppercase tracking-wider">
                    {featuredCologne.house}
                  </p>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mt-1">
                    <button
                      type="button"
                      onClick={() => onInspectCologne(featuredCologne)}
                      className="text-left hover:text-light-primary transition-colors cursor-pointer"
                    >
                      {featuredCologne.name}
                    </button>
                  </h2>
                  <p className="font-body text-body-lg text-light-on-surface-variant text-pretty mt-2">
                    {featuredCologne.summary}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5 pt-4 border-t border-light-outline-variant">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-light-on-surface">
                      Key Notes &amp; Occasions
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectCologne(featuredCologne)}
                      className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                    >
                      Full Notes →
                    </button>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {featuredCologne.notesLine}
                  </p>
                  <p className="font-mono text-mono-sm text-light-secondary tabular-nums">
                    {featuredCologne.occasions.join(' · ')} · {featuredCologne.longevity}
                  </p>
                </div>
              </div>

              <footer className="pt-4 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {featuredCologne.inStock
                    ? '5 ml Glass Atomizer · In Stock'
                    : 'Currently Out of Stock'}
                </span>
                {renderBuyControls(featuredCologne, true)}
              </footer>
            </div>
          </article>
        </section>
      )}

      {/* Cologne Grid */}
      {collectionColognes.length > 0 && (
        <section aria-label="5 ml cologne collection" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {showSpotlight ? '5 ml Collection' : 'Matching Colognes'}
            </h2>
            <span className="font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
              Every bottle is 5 ml (~70 sprays)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {collectionColognes.map((cologne) => (
              <article
                key={cologne.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden flex flex-col h-full transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onInspectCologne(cologne)}
                  className="w-full aspect-[4/3] bg-light-surface-container-low overflow-hidden text-left cursor-pointer group shrink-0"
                  aria-label={`View notes for ${cologne.house} ${cologne.name}`}
                >
                  <DecantImage
                    cologne={cologne}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                      !cologne.inStock ? 'opacity-60 grayscale-[35%]' : ''
                    }`}
                  />
                </button>

                <div className="p-6 flex flex-col gap-3 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-light-primary uppercase tracking-wider">
                        {cologne.house}
                      </p>
                      <h3 className="font-headline text-headline-sm text-light-on-surface mt-0.5">
                        <button
                          type="button"
                          onClick={() => onInspectCologne(cologne)}
                          className="text-left hover:text-light-primary transition-colors cursor-pointer"
                        >
                          {cologne.name}
                        </button>
                      </h3>
                    </div>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums font-semibold shrink-0">
                      ${cologne.price}
                    </span>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {cologne.notesLine}
                  </p>

                  <div className="mt-auto pt-2 flex items-center justify-between gap-2 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    <span className="truncate">
                      {cologne.longevity} · {cologne.occasions[0]}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectCologne(cologne)}
                      className="font-label text-label-md text-light-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Notes
                    </button>
                  </div>
                </div>

                <footer className="px-6 py-4 border-t border-light-outline-variant flex items-center justify-between gap-3">
                  <span
                    className={`font-mono text-mono-sm tabular-nums whitespace-nowrap ${
                      cologne.inStock ? 'text-light-secondary' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {cologne.inStock ? '5 ml · In Stock' : 'Out of Stock'}
                  </span>
                  {renderBuyControls(cologne)}
                </footer>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Simple How Ordering Works */}
      <section
        id="how-it-works"
        aria-label="How SMS ordering works"
        className="pt-8 border-t border-light-outline-variant grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-20"
      >
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-6 flex flex-col gap-1.5">
          <h3 className="font-title text-title-md text-light-on-surface">
            01. Authentic 5 ml Glass
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Freshly syphoned from original retail bottles into clean 5 ml fine-mist atomizers (~70
            sprays each).
          </p>
        </div>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-6 flex flex-col gap-1.5">
          <h3 className="font-title text-title-md text-light-on-surface">
            02. Tap Buy &amp; Send SMS
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Pick one bottle or mix multiple scents, then tap Send SMS — your order text is ready
            for {storeConfig.smsDisplay}.
          </p>
        </div>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-6 flex flex-col gap-1.5">
          <h3 className="font-title text-title-md text-light-on-surface">
            03. Cash or Venmo Handoff
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {storeConfig.pickupNote}, or USPS shipping (${storeConfig.shippingCost}, free on{' '}
            {storeConfig.freeShippingMin}+ bottles). Venmo {storeConfig.venmoHandle} or Cash.
          </p>
        </div>
      </section>
    </main>
  );
}
