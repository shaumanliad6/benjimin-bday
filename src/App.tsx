/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { BagDrawer } from './components/BagDrawer';
import { CatalogView } from './components/CatalogView';
import { DecantDetailModal } from './components/DecantDetailModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer, Header, type AppPage } from './components/Layout';
import { OperatorView } from './components/OperatorView';
import { SecretDoorModal } from './components/SecretDoorModal';
import type { Cologne } from './data/catalog';
import { StoreProvider, useStore } from './state/store';

function getInitialPage(): AppPage {
  if (typeof window !== 'undefined' && window.location.hash === '#operator') {
    return 'operator';
  }
  return 'store';
}

function AtelierApp() {
  const { addToCart, getCartQuantity, isOperator, operatorUnlocked } = useStore();
  const [requestedPage, setPage] = useState<AppPage>(getInitialPage);
  const canSeeOperator = isOperator || operatorUnlocked;
  const page: AppPage = requestedPage === 'operator' && canSeeOperator ? 'operator' : 'store';
  const [bagOpen, setBagOpen] = useState(false);
  const [secretOpen, setSecretOpen] = useState(false);
  const [inspectedCologne, setInspectedCologne] = useState<Cologne | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      setPage(window.location.hash === '#operator' ? 'operator' : 'store');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigate = (next: AppPage) => {
    setPage(next);
    window.location.hash = next === 'operator' ? '#operator' : '#store';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToHowItWorks = () => {
    if (page !== 'store') {
      setPage('store');
      window.location.hash = '#store';
      window.setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddedToBag = (cologne: Cologne) => {
    setToastText(`Added ${cologne.name} ($${cologne.price})`);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 3200);
  };

  const handleQuickBuySms = (cologne: Cologne) => {
    if (getCartQuantity(cologne.id) === 0) {
      addToCart(cologne.id, 1);
    }
    setToastText(null);
    setBagOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Header
        currentPage={page}
        onNavigate={navigate}
        onJumpToHowItWorks={handleJumpToHowItWorks}
        onOpenBag={() => setBagOpen(true)}
      />

      {page === 'store' ? (
        <CatalogView
          onInspectCologne={setInspectedCologne}
          onQuickBuySms={handleQuickBuySms}
          onAddedToBag={handleAddedToBag}
        />
      ) : (
        <OperatorView />
      )}

      <Footer
        onNavigate={navigate}
        onOpenBag={() => setBagOpen(true)}
        onOpenSecret={() => setSecretOpen(true)}
      />

      <SecretDoorModal
        open={secretOpen}
        onClose={() => setSecretOpen(false)}
        onOperatorUnlocked={() => {
          setSecretOpen(false);
          navigate('operator');
        }}
      />

      {toastText && !bagOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm bg-light-inverse-surface text-light-inverse-on-surface rounded px-4 py-3 shadow-lg flex items-center gap-3 modal-panel-enter"
        >
          <CheckCircle2 className="w-4 h-4 text-light-secondary-container shrink-0" aria-hidden="true" />
          <span className="font-body text-body-md">{toastText}</span>
          <button
            type="button"
            onClick={() => {
              setToastText(null);
              setBagOpen(true);
            }}
            className="ml-1 font-label text-label-md text-light-inverse-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Send SMS
          </button>
        </div>
      )}

      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />

      <DecantDetailModal
        cologne={inspectedCologne}
        onClose={() => setInspectedCologne(null)}
        onBuyViaSms={handleQuickBuySms}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AtelierApp />
      </StoreProvider>
    </ErrorBoundary>
  );
}
