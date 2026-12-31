import { Droplet, FlaskConical, MessageSquare } from 'lucide-react';
import { useStore } from '../state/store';

export type AppPage = 'store' | 'operator';

interface HeaderProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onJumpToHowItWorks: () => void;
  onOpenBag: () => void;
}

export function Header({
  currentPage,
  onNavigate,
  onJumpToHowItWorks,
  onOpenBag,
}: HeaderProps) {
  const { storeConfig, cartCount, cartSubtotal, isOperator, operatorUnlocked, orders } =
    useStore();
  const showOperatorLink = isOperator || operatorUnlocked;
  const newOrderCount = isOperator ? orders.filter((o) => o.status === 'new').length : 0;

  return (
    <header className="border-b border-light-outline-variant bg-light-surface-container-lowest sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('store')}
          className="inline-flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <FlaskConical className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
          <span className="font-headline text-headline-sm text-light-on-surface group-hover:text-light-primary transition-colors duration-150">
            {storeConfig.brandName}
          </span>
        </button>

        {/* Zone 2: Clean single-line links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-7">
          <button
            type="button"
            onClick={() => onNavigate('store')}
            aria-current={currentPage === 'store' ? 'page' : undefined}
            className={`font-label text-label-lg pb-0.5 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors duration-150 ${
              currentPage === 'store'
                ? 'text-light-primary border-light-primary'
                : 'text-light-on-surface-variant border-transparent hover:text-light-on-surface'
            }`}
          >
            Colognes
          </button>

          <button
            type="button"
            onClick={onJumpToHowItWorks}
            className="hidden sm:inline-block font-label text-label-lg pb-0.5 whitespace-nowrap shrink-0 cursor-pointer border-b-2 border-transparent text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-150"
          >
            How It Works
          </button>

          {showOperatorLink && (
            <button
              type="button"
              onClick={() => onNavigate('operator')}
              aria-current={currentPage === 'operator' ? 'page' : undefined}
              className={`font-label text-label-lg pb-0.5 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors duration-150 ${
                currentPage === 'operator'
                  ? 'text-light-primary border-light-primary'
                  : 'text-light-on-surface-variant border-transparent hover:text-light-on-surface'
              }`}
            >
              {newOrderCount > 0 ? `Operator (${newOrderCount})` : 'Operator'}
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary SMS Order CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary px-4 py-2 rounded border border-light-primary hover:bg-light-primary-container transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-lg tabular-nums">
              {cartCount > 0 ? `Send SMS (${cartCount}) · $${cartSubtotal}` : 'Send SMS'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

interface FooterProps {
  onNavigate: (page: AppPage) => void;
  onOpenBag: () => void;
  onOpenSecret: () => void;
}

export function Footer({ onNavigate, onOpenBag, onOpenSecret }: FooterProps) {
  const { storeConfig, isOperator, operatorUnlocked } = useStore();
  const showOperatorLink = isOperator || operatorUnlocked;

  return (
    <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1.5 font-headline text-headline-sm text-light-on-surface">
            {storeConfig.brandName}
            <button
              type="button"
              onClick={onOpenSecret}
              aria-label="Drop"
              className="inline-flex items-center justify-center w-6 h-6 -m-1 rounded-full text-light-outline-variant hover:text-light-primary focus-visible:text-light-primary transition-colors duration-500"
            >
              <Droplet className="w-3 h-3" aria-hidden="true" />
            </button>
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            5 ml glass spray atomizers · SMS {storeConfig.smsDisplay}
            {storeConfig.venmoHandle ? ` · Venmo ${storeConfig.venmoHandle}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-label text-label-md text-light-on-surface-variant">
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="hover:text-light-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            Colognes
          </button>
          <button
            type="button"
            onClick={onOpenBag}
            className="hover:text-light-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            Order via SMS
          </button>
          {showOperatorLink && (
            <button
              type="button"
              onClick={() => onNavigate('operator')}
              className="hover:text-light-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              Operator Panel
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
