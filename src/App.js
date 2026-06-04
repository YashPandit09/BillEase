import React, { useState, useEffect, useCallback } from 'react';
import './styles/App.css';
import './styles/InvoiceStyles.css';
import AppBar from './components/AppBar';
import CompanySelection from './components/CompanySelection';
import InvoiceList from './components/InvoiceList';
import InvoiceGenerator from './components/InvoiceGenerator';
import SellerSettings from './components/SellerSettings';
import { ToastProvider } from './components/Toast';
import { seedIfEmpty, read, KEYS } from './utils/storage';

function App() {
  const [sellers, setSellers] = useState([]);
  const [selectedSellerId, setSelectedSellerId] = useState(null);
  const [view, setView] = useState('list'); // 'list' | 'edit' | 'settings'
  const [activeInvoiceId, setActiveInvoiceId] = useState(null);

  // Seed defaults / migrate legacy data once, then load sellers.
  useEffect(() => {
    seedIfEmpty();
    setSellers(read(KEYS.sellers, []));
  }, []);

  const reloadSellers = useCallback(() => setSellers(read(KEYS.sellers, [])), []);

  const selectedSeller = sellers.find((s) => s.id === selectedSellerId) || null;

  const openSeller = (seller, nextView = 'list') => {
    setSelectedSellerId(seller.id);
    setActiveInvoiceId(null);
    setView(nextView);
  };

  const goHome = () => {
    setSelectedSellerId(null);
    setActiveInvoiceId(null);
    setView('list');
  };

  return (
    <ToastProvider>
      <AppBar company={selectedSeller} onSwitchCompany={goHome} />
      <div className="app-container">
        {!selectedSeller && (
          <CompanySelection
            companies={sellers}
            onSelectCompany={(seller) => openSeller(seller, 'list')}
            onEditCompany={(seller) => openSeller(seller, 'settings')}
          />
        )}

        {selectedSeller && view === 'list' && (
          <InvoiceList
            seller={selectedSeller}
            onNew={() => {
              setActiveInvoiceId(null);
              setView('edit');
            }}
            onOpen={(invoiceId) => {
              setActiveInvoiceId(invoiceId);
              setView('edit');
            }}
            onSettings={() => setView('settings')}
            onBack={goHome}
          />
        )}

        {selectedSeller && view === 'edit' && (
          <InvoiceGenerator
            seller={selectedSeller}
            invoiceId={activeInvoiceId}
            onBack={() => setView('list')}
            onSaved={() => setView('list')}
          />
        )}

        {selectedSeller && view === 'settings' && (
          <SellerSettings
            seller={selectedSeller}
            onBack={() => setView('list')}
            onSaved={() => {
              reloadSellers();
              setView('list');
            }}
          />
        )}
      </div>
    </ToastProvider>
  );
}

export default App;
