import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  Award,
  ChefHat,
  Loader2,
  Plus,
  Refrigerator,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { AchievementsView } from './components/AchievementsView';
import { AddFoodModal } from './components/AddFoodModal';
import { FamilyKitchenView } from './components/FamilyKitchenView';
import { InventoryView } from './components/InventoryView';
import { OnboardingView } from './components/OnboardingView';
import { PantryView } from './components/PantryView';
import { RecipesView } from './components/RecipesView';
import { ShoppingListView } from './components/ShoppingListView';
import { TutorialOverlay } from './components/TutorialOverlay';
import type { KitchenState, SessionInfo, StorageLocation, WSEventPayload } from './types/fresko';

type NavTab = 'nevera' | 'despensa' | 'recetas' | 'compra' | 'logros' | 'familia';

interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'warning' | 'success';
}

const TUTORIAL_STORAGE_KEY = 'fresko_tutorial_completed_v1';
const SESSION_STORAGE_KEY = 'fresko_active_session_v1';

export default function App() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [kitchen, setKitchen] = useState<KitchenState | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(() => {
    try {
      return Boolean(window.localStorage.getItem(SESSION_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<NavTab>('nevera');
  const [addFoodModal, setAddFoodModal] = useState<{
    open: boolean;
    location?: StorageLocation;
    shelf?: number;
  }>({ open: false });
  const [showTutorial, setShowTutorial] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const pushToast = useCallback(
    (message: string, variant: 'info' | 'warning' | 'success' = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ id, message, variant }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Restore saved device session automatically on app load / reload / version updates
  useEffect(() => {
    let cancelled = false;

    async function restoreSavedSession() {
      let raw: string | null = null;
      try {
        raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      } catch {
        if (!cancelled) setRestoringSession(false);
        return;
      }

      if (!raw) {
        if (!cancelled) setRestoringSession(false);
        return;
      }

      let parsed: SessionInfo | null = null;
      try {
        parsed = JSON.parse(raw) as SessionInfo;
      } catch {
        try {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
        if (!cancelled) setRestoringSession(false);
        return;
      }

      if (!parsed?.token) {
        try {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
        if (!cancelled) setRestoringSession(false);
        return;
      }

      try {
        const res = await fetch('/api/kitchen', {
          headers: { Authorization: `Bearer ${parsed.token}` },
        });
        if (!res.ok) {
          if (res.status === 401 || res.status === 404) {
            try {
              window.localStorage.removeItem(SESSION_STORAGE_KEY);
            } catch {
              // Ignore storage error
            }
          }
          return;
        }
        const data = await res.json();
        if (!cancelled && data.kitchen) {
          setSession(parsed);
          setKitchen(data.kitchen);
        }
      } catch {
        // Keep stored session on transient network failure
      } finally {
        if (!cancelled) setRestoringSession(false);
      }
    }

    restoreSavedSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!session) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    let unmounted = false;

    function connect() {
      if (unmounted || !session) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token: session.token }));
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as WSEventPayload;
          if (payload.type === 'kitchen:sync') {
            setKitchen(payload.kitchen);
            if (payload.notification) {
              pushToast(
                payload.notification.mensaje,
                payload.notification.tipo === 'caducidad' ? 'warning' : 'info'
              );
            }
          } else if (payload.type === 'kitchen:deleted') {
            try {
              window.localStorage.removeItem(SESSION_STORAGE_KEY);
            } catch {
              // Ignore storage error
            }
            setSession(null);
            setKitchen(null);
            setActiveTab('nevera');
            setShowTutorial(false);
            pushToast(payload.mensaje, 'warning');
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = () => {
        if (!unmounted && session) {
          reconnectTimerRef.current = window.setTimeout(connect, 3000);
        }
      };
    }

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [session, pushToast]);

  function handleOnboardingComplete(newSession: SessionInfo, newKitchen: KitchenState) {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(newSession));
    } catch {
      // Ignore storage error
    }
    setSession(newSession);
    setKitchen(newKitchen);
    setActiveTab('nevera');

    // Start tutorial automatically ONLY the first time in the device
    try {
      const done = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
      if (done !== 'true') {
        setShowTutorial(true);
      }
    } catch {
      setShowTutorial(true);
    }
  }

  function handleFinishTutorial() {
    setShowTutorial(false);
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage error
    }
  }

  function handleLeftKitchen(mensaje: string) {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setSession(null);
    setKitchen(null);
    setActiveTab('nevera');
    setShowTutorial(false);
    pushToast(mensaje, 'info');
  }

  if (restoringSession) {
    return (
      <div className="min-h-screen bg-[#F8FAF9] text-[#111815] flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 animate-spin text-[#15803D]" />
        <p className="text-sm font-medium text-[#526058]">Recuperando tu cocina compartida...</p>
      </div>
    );
  }

  if (!session || !kitchen) {
    return (
      <>
        <OnboardingView onComplete={handleOnboardingComplete} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Refrigerator }> = [
    { id: 'nevera', label: 'Nevera', icon: Refrigerator },
    { id: 'despensa', label: 'Despensa', icon: Archive },
    { id: 'recetas', label: 'Recetas', icon: ChefHat },
    { id: 'compra', label: 'Compra', icon: ShoppingCart },
    { id: 'logros', label: 'Logros', icon: Award },
    { id: 'familia', label: 'Familia', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-[#111815] flex flex-col pb-16 md:pb-0">
      {/* Desktop Top Bar */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E4EAE6]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <a
            href="#nevera"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('nevera');
            }}
            className="font-display text-xl font-bold tracking-tight text-[#111815] whitespace-nowrap shrink-0"
          >
            Fresko
          </a>

          <nav aria-label="Navegación principal" className="flex items-center gap-5 lg:gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tutorial={`nav-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-[#111815] border-[#15803D]'
                      : 'text-[#526058] border-transparent hover:text-[#111815]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            data-tutorial="add-food-btn"
            onClick={() =>
              setAddFoodModal({
                open: true,
                location: activeTab === 'despensa' ? 'despensa' : undefined,
              })
            }
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Añadir alimento
          </button>
        </div>
      </header>

      {/* Mobile Compact Top Bar (48px) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E4EAE6] h-12 px-4 flex items-center justify-between gap-4">
        <span className="font-display text-lg font-bold tracking-tight text-[#111815] whitespace-nowrap shrink-0">
          Fresko
        </span>
        <button
          type="button"
          data-tutorial="add-food-btn"
          onClick={() =>
            setAddFoodModal({
              open: true,
              location: activeTab === 'despensa' ? 'despensa' : undefined,
            })
          }
          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Añadir
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'nevera' && (
          <InventoryView
            token={session.token}
            kitchen={kitchen}
            onOpenAddFood={(location, shelf) =>
              setAddFoodModal({ open: true, location, shelf })
            }
            onKitchenUpdate={setKitchen}
            onToast={pushToast}
          />
        )}
        {activeTab === 'despensa' && (
          <PantryView
            token={session.token}
            kitchen={kitchen}
            onOpenAddFood={(location, shelf) =>
              setAddFoodModal({ open: true, location, shelf })
            }
            onKitchenUpdate={setKitchen}
            onToast={pushToast}
          />
        )}
        {activeTab === 'recetas' && (
          <RecipesView
            token={session.token}
            kitchen={kitchen}
            onKitchenUpdate={setKitchen}
            onToast={pushToast}
          />
        )}
        {activeTab === 'compra' && (
          <ShoppingListView
            token={session.token}
            kitchen={kitchen}
            onKitchenUpdate={setKitchen}
            onToast={pushToast}
          />
        )}
        {activeTab === 'logros' && <AchievementsView kitchen={kitchen} />}
        {activeTab === 'familia' && (
          <FamilyKitchenView
            token={session.token}
            currentMemberId={session.memberId}
            kitchen={kitchen}
            onLeftKitchen={handleLeftKitchen}
            onReplayTutorial={() => {
              setActiveTab('nevera');
              setShowTutorial(true);
            }}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-[#E4EAE6] grid grid-cols-6 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-tutorial={`nav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-[#15803D]' : 'text-[#526058]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium tracking-tight truncate max-w-full px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Add Food Modal */}
      {addFoodModal.open && (
        <AddFoodModal
          token={session.token}
          structure={kitchen.configuracionEstructura}
          initialLocation={addFoodModal.location}
          initialShelf={addFoodModal.shelf}
          onClose={() => setAddFoodModal({ open: false })}
          onAdded={(updatedKitchen, alertMsg, unlockedNames) => {
            setKitchen(updatedKitchen);
            setAddFoodModal({ open: false });
            pushToast('Alimento guardado correctamente.', 'success');
            if (alertMsg) {
              pushToast(alertMsg, 'warning');
            }
            if (unlockedNames && unlockedNames.length > 0) {
              for (const name of unlockedNames) {
                pushToast(`Logro desbloqueado: ${name}`, 'info');
              }
            }
          }}
        />
      )}

      {/* First-Time Interactive Spotlight Tutorial */}
      {showTutorial && <TutorialOverlay onFinish={handleFinishTutorial} />}

      {/* Real-time Notification Toasts */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 md:bottom-6 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const colors =
          toast.variant === 'warning'
            ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            : toast.variant === 'success'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-white border-[#E4EAE6] text-[#111815]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto border rounded-xl px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-sm ${colors}`}
          >
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
