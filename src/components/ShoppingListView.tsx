import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Loader2,
  MapPin,
  PackageCheck,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { KitchenState, ShoppingItem, StorageLocation } from '../types/fresko';
import { formatStorageLocation, getMaxShelvesForLocation } from '../utils/freshness';

interface ShoppingListViewProps {
  token: string;
  kitchen: KitchenState;
  onKitchenUpdate: (kitchen: KitchenState) => void;
  onToast: (message: string, variant?: 'info' | 'warning' | 'success') => void;
}

export function ShoppingListView({
  token,
  kitchen,
  onKitchenUpdate,
  onToast,
}: ShoppingListViewProps) {
  const [nombreAlimento, setNombreAlimento] = useState('');
  const [manualLoc, setManualLoc] = useState<StorageLocation>('nevera_interior');
  const [manualShelf, setManualShelf] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const maxManualShelf = getMaxShelvesForLocation(manualLoc, kitchen.configuracionEstructura);

  // Prune selected IDs whenever the underlying kitchen list changes
  useEffect(() => {
    const validIds = new Set(kitchen.listaCompra.map((i) => i.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [kitchen.listaCompra]);

  function handleManualLocationChange(nextLoc: StorageLocation) {
    setManualLoc(nextLoc);
    const nextMax = getMaxShelvesForLocation(nextLoc, kitchen.configuracionEstructura);
    if (manualShelf > nextMax) setManualShelf(nextMax);
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const clean = nombreAlimento.trim();
    if (clean.length < 2 || clean.length > 60) {
      setErrorMsg('Introduce un alimento de entre 2 y 60 caracteres.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/shopping-list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombreAlimento: clean,
          ubicacionOrigen: manualLoc,
          baldaOrigen: manualShelf,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo añadir el producto.');
        return;
      }
      setNombreAlimento('');
      onKitchenUpdate(data.kitchen);
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  function handleToggleTemp(item: ShoppingItem) {
    setErrorMsg('');
    setSelectedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  }

  function handleCancelPurchase() {
    setErrorMsg('');
    setSelectedIds([]);
    onToast('Marcado temporal cancelado. La lista vuelve a su estado previo.', 'info');
  }

  async function handleFinishPurchase() {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/shopping-list/finish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itemIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo completar la reposición de la compra.');
        return;
      }
      setSelectedIds([]);
      onKitchenUpdate(data.kitchen);
      onToast(
        `Compra terminada: ${data.restockedCount} ${
          data.restockedCount === 1 ? 'producto devuelto' : 'productos devueltos'
        } a su lugar exacto.`,
        'success'
      );
      if (Array.isArray(data.unlockedAchievements)) {
        for (const ach of data.unlockedAchievements) {
          onToast(
            `Logro #${ach.numero} desbloqueado: ${ach.nombre} · ${ach.recompensaIman}`,
            'info'
          );
        }
      }
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: ShoppingItem) {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/shopping-list/${item.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.kitchen) {
        setSelectedIds((prev) => prev.filter((id) => id !== item.id));
        onKitchenUpdate(data.kitchen);
        onToast(`"${item.nombreAlimento}" eliminado definitivamente de la lista.`, 'info');
      }
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    }
  }

  function formatOriginText(item: ShoppingItem): string {
    const loc = item.ubicacionOrigen ?? 'despensa';
    const maxShelf = getMaxShelvesForLocation(loc, kitchen.configuracionEstructura);
    const origShelf = item.baldaOrigen ?? 1;
    const effectiveShelf = Math.min(origShelf, maxShelf);
    const shelfUnit = loc === 'nevera_puerta' ? 'Estante' : 'Balda';
    if (origShelf > maxShelf) {
      return `${formatStorageLocation(loc)} · ${shelfUnit} ${effectiveShelf} (ajustada desde ${origShelf})`;
    }
    return `${formatStorageLocation(loc)} · ${shelfUnit} ${effectiveShelf}`;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111815]">
            Lista de la compra
          </h1>
          <p className="mt-1 text-sm text-[#526058]">
            Marca los productos que compres y pulsa «Terminar compra» para devolverlos a su sitio
            exacto en la cocina.
          </p>
        </div>

        <div className="text-sm text-[#526058] tabular-nums">
          {kitchen.listaCompra.length} en lista · {selectedIds.length} marcados
        </div>
      </div>

      {/* Add item form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#E4EAE6] rounded-2xl p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            maxLength={60}
            value={nombreAlimento}
            onChange={(e) => {
              setNombreAlimento(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Añadir producto (ej. Leche entera, Pan integral...)"
            className="md:col-span-5 min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-sm text-[#111815] placeholder:text-[#8A968F] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
          />
          <select
            aria-label="Lugar donde se guardará al reponer"
            value={manualLoc}
            onChange={(e) => handleManualLocationChange(e.target.value as StorageLocation)}
            className="md:col-span-3 min-h-[46px] px-3 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-sm text-[#111815] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
          >
            <option value="nevera_interior">Nevera (interior)</option>
            <option value="nevera_puerta">Nevera (puerta)</option>
            <option value="congelador">Congelador</option>
            <option value="despensa">Despensa</option>
          </select>
          <select
            aria-label="Balda de reposición"
            value={manualShelf}
            onChange={(e) => setManualShelf(Number(e.target.value))}
            className="md:col-span-2 min-h-[46px] px-3 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-sm text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
          >
            {Array.from({ length: maxManualShelf }, (_, idx) => idx + 1).map((n) => (
              <option key={n} value={n}>
                {manualLoc === 'nevera_puerta' ? `Estante ${n}` : `Balda ${n}`}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy}
            className="md:col-span-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Añadir
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
          >
            {errorMsg}
          </div>
        )}
      </form>

      {kitchen.listaCompra.length === 0 ? (
        <div className="bg-white border border-[#E4EAE6] rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center mx-auto">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#111815]">
            Lista de la compra vacía
          </h2>
          <p className="text-sm text-[#526058] max-w-md mx-auto">
            Cuando pulses «Consumir todo» en un alimento aparecerá aquí con su ubicación exacta para
            reponerlo cuando termines la compra.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <section className="bg-white border border-[#E4EAE6] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4EAE6] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#111815]">
                Productos en lista ({kitchen.listaCompra.length})
              </h2>
              <span className="text-xs text-[#526058]">
                Puedes marcar o desmarcar libremente antes de confirmar
              </span>
            </div>

            <ul className="divide-y divide-[#F1F5F3]">
              {kitchen.listaCompra.map((item) => {
                const isChecked = selectedIds.includes(item.id);
                return (
                  <li
                    key={item.id}
                    className={`px-5 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                      isChecked ? 'bg-[#F0FDF4]/60' : 'hover:bg-[#F8FAF9]'
                    }`}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => handleToggleTemp(item)}
                      className="flex-1 min-h-[44px] flex items-center gap-3.5 text-left cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-[#15803D] border-[#15803D] text-white'
                            : 'border-[#C7D3CC] bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      {item.fotoUrl && (
                        <img
                          src={item.fotoUrl}
                          alt={item.nombreAlimento}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-[#E4EAE6] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            isChecked ? 'text-[#15803D] line-through' : 'text-[#111815]'
                          }`}
                        >
                          {item.nombreAlimento}
                        </p>
                        <p className="text-xs text-[#526058] flex flex-wrap items-center gap-x-1.5 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#15803D]" />
                            {formatOriginText(item)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.origen === 'consumo' ? 'Consumido' : 'Añadido manual'} (
                            {item.addedByName})
                          </span>
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(item)}
                      aria-label={`Eliminar ${item.nombreAlimento}`}
                      title="Eliminar definitivamente sin reponer en la cocina"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526058] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Confirm or cancel shopping trip */}
          <div className="bg-white border border-[#E4EAE6] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-[#526058]">
              {selectedIds.length === 0 ? (
                <span>
                  Marca los alimentos que hayas comprado para devolverlos a su balda exacta.
                </span>
              ) : (
                <span className="text-[#111815] font-medium">
                  {selectedIds.length}{' '}
                  {selectedIds.length === 1 ? 'producto marcado' : 'productos marcados'} para
                  reponer en la cocina.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={handleCancelPurchase}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-[#111815] inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Cancelar
              </button>

              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={handleFinishPurchase}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PackageCheck className="w-4 h-4" />
                )}
                Terminar compra / Añadir alimentos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
