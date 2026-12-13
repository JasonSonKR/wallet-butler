import { useState } from 'react';
import type { Txn } from './lib/data';
import { useLedger } from './store/useLedger';
import { AppShell, type Tab } from './components/AppShell';
import { QuickAdd } from './components/QuickAdd';
import { ToastViewport } from './components/Toast';
import { TxnSheet } from './components/TxnSheet';
import { Onboarding } from './pages/Onboarding';
import { Home } from './pages/Home';
import { Ledger } from './pages/Ledger';
import { Budget } from './pages/Budget';
import { Impulse } from './pages/Impulse';
import { Assets } from './pages/Assets';
import { Settings } from './pages/Settings';

export default function App() {
  const onboarded = useLedger((s) => s.onboarded);
  const [tab, setTab] = useState<Tab>('home');
  const [quickOpen, setQuickOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openTxn, setOpenTxn] = useState<Txn | null>(null);

  if (!onboarded) {
    return (
      <>
        <Onboarding />
        <ToastViewport />
      </>
    );
  }

  const page = {
    home: (
      <Home
        onTab={setTab}
        onSettings={() => setSettingsOpen(true)}
        onOpenTxn={setOpenTxn}
        onQuickAdd={() => setQuickOpen(true)}
      />
    ),
    ledger: <Ledger onOpenTxn={setOpenTxn} />,
    budget: <Budget onTab={setTab} />,
    impulse: <Impulse onOpenTxn={setOpenTxn} />,
    assets: <Assets />,
  }[tab];

  return (
    <>
      <AppShell tab={tab} onTab={setTab} onQuickAdd={() => setQuickOpen(true)} onSettings={() => setSettingsOpen(true)}>
        {page}
      </AppShell>
      <QuickAdd open={quickOpen} onClose={() => setQuickOpen(false)} />
      <TxnSheet txn={openTxn} onClose={() => setOpenTxn(null)} />
      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ToastViewport />
    </>
  );
}
