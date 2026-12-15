import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  Loader2,
  PackageOpen,
  Plus,
  SlidersHorizontal,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { FoodItem, KitchenState, StorageLocation } from '../types/fresko';
import { getFreshnessMeta } from '../utils/freshness';
import { CustomizeModal } from './CustomizeModal';
import { EditFoodPhotoModal } from './EditFoodPhotoModal';
import { MoveFoodModal } from './MoveFoodModal';

interface PantryViewProps {
  token: string;
  kitchen: KitchenState;
  onOpenAddFood: (location?: StorageLocation, shelf?: number) => void;
  onKitchenUpdate: (kitchen: KitchenState) => void;
  onToast: (message: string, variant?: 'info' | 'warning' | 'success') => void;
}

export function PantryView({
  token,
  kitchen,
  onOpenAddFood,
  onKitchenUpdate,
  onToast,
}: PantryViewProps) {
  const [managingShelves, setManagingShelves] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [movingFood, setMovingFood] = useState<FoodItem | null>(null);
  const [photoEditingFood, setPhotoEditingFood] = useState<FoodItem | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const maxPantryShelves = kitchen.configuracionEstructura.baldasDespensa;

  const pantryItems = useMemo(
    () =>
      kitchen.alimentos
        .filter((f) => f.ubicacionAlmacen === 'despensa')
        .sort((a, b) => a.fechaCaducidad.localeCompare(b.fechaCaducidad)),
    [kitchen.alimentos]
  );

  const atRiskCount = useMemo(
    () =>
      pantryItems.filter((item) => {
        const meta = getFreshnessMeta(item.fechaCaducidad, item.estadoConsumo);
        return meta.state === 'warning' || meta.state === 'expired';
      }).length,
    [pantryItems]
  );

  function itemsOnShelf(shelf: number) {
    return pantryItems.filter((f) => f.numeroBalda === shelf);
  }

  async function handleConsume(food: FoodItem) {
    setBusyId(food.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/foods/${food.id}/consume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo marcar el alimento como consumido.');
        return;
      }
      onKitchenUpdate(data.kitchen);
      onToast(
        `"${data.consumedName}" consumido y añadido a la lista de la compra.`,
        'success'
      );
      if (Array.isArray(data.unlockedAchievements) && data.unlockedAchievements.length > 0) {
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
      setBusyId(null);
    }
  }

  async function handleMarkOpened(food: FoodItem) {
    setBusyId(food.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/foods/${food.id}/open`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo marcar el alimento como abierto.');
        return;
      }
      onKitchenUpdate(data.kitchen);
      onToast(
        data.mensaje || `"${food.nombreAlimento}" marcado como abierto.`,
        data.needsEarlyReview ? 'warning' : 'info'
      );
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(food: FoodItem) {
    setBusyId(food.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/foods/${food.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo eliminar el alimento.');
        return;
      }
      onKitchenUpdate(data.kitchen);
      onToast(`"${food.nombreAlimento}" retirado de la despensa.`, 'info');
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111815]">
            Despensa
          </h1>
          <p className="mt-1 text-sm text-[#526058]">
            Visualiza directamente tus alimentos sobre las baldas o haz clic en la despensa para
            gestionar baldas y productos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-semibold text-[#111815] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#15803D]" />
            Personalizar
          </button>

          <button
            type="button"
            onClick={() => onOpenAddFood('despensa', 1)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Añadir a despensa
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">Productos en despensa</span>
          <span className="mt-1 text-2xl font-bold text-[#111815] tabular-nums block">
            {pantryItems.length}
          </span>
        </div>
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">Baldas configuradas</span>
          <span className="mt-1 text-2xl font-bold text-[#111815] tabular-nums block">
            {maxPantryShelves}
          </span>
        </div>
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">Por caducar</span>
          <span
            className={`mt-1 text-2xl font-bold tabular-nums block ${
              atRiskCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
            }`}
          >
            {atRiskCount}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {!managingShelves ? (
        /* Direct visual shelves display — clicking the pantry opens shelf & product management */
        <div
          role="button"
          tabIndex={0}
          onClick={() => setManagingShelves(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setManagingShelves(true);
            }
          }}
          aria-label="Hacer clic en la despensa para gestionar baldas y productos"
          className="bg-[#FAF7F2] border-2 border-[#DFD6C7] hover:border-[#B45309] rounded-3xl p-5 sm:p-6 space-y-5 transition-colors cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#B45309]/30"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                <Archive className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#111815]">
                  Vista directa de la despensa
                </h2>
                <p className="text-xs text-[#526058]">
                  Haz clic en la despensa para gestionar cada balda, añadir, mover o consumir productos.
                </p>
              </div>
            </div>

            <span className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white border border-[#DFD6C7] group-hover:border-[#B45309] text-xs font-semibold text-[#111815] inline-flex items-center">
              Gestionar baldas
            </span>
          </div>

          {pantryItems.length === 0 ? (
            <div className="bg-white/90 border border-[#EAE2D3] rounded-2xl p-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center mx-auto">
                <PackageOpen className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#111815]">
                Tu despensa está vacía ahora mismo
              </p>
              <p className="text-xs text-[#526058]">
                Haz clic aquí para abrir la gestión de sus {maxPantryShelves} baldas y guardar tus
                productos secos o conservas.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from({ length: maxPantryShelves }, (_, idx) => idx + 1).map((shelf) => {
                const shelfItems = itemsOnShelf(shelf);
                return (
                  <div
                    key={`pantry-visual-${shelf}`}
                    className="bg-white border border-[#E6DFD3] rounded-2xl p-3.5 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#7C5C38] tabular-nums">
                      <span>Balda {shelf}</span>
                      <span>{shelfItems.length}</span>
                    </div>

                    {shelfItems.length === 0 ? (
                      <div className="h-2 rounded-full bg-[#EFE9DD]" />
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        {shelfItems.map((food) => {
                          const freshness = getFreshnessMeta(food.fechaCaducidad, food.estadoConsumo);
                          return (
                            <div
                              key={food.id}
                              className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center gap-2.5"
                            >
                              {food.fotoUrl && (
                                <img
                                  src={food.fotoUrl}
                                  alt={food.nombreAlimento}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded-lg object-cover border border-[#E4EAE6] shrink-0"
                                />
                              )}
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-semibold text-[#111815]">
                                    {food.nombreAlimento}
                                  </p>
                                  {food.estadoConsumo === 'abierto_parcial' && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]">
                                      Abierto
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`text-[11px] font-medium tabular-nums inline-flex items-center gap-1 ${freshness.textColorClass}`}
                                >
                                  {freshness.state === 'fresh' ? (
                                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <AlertTriangle className="w-3 h-3 shrink-0" />
                                  )}
                                  {freshness.detailText}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Interactive shelf & product management view */
        <section className="bg-white border border-[#E4EAE6] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EAE6] pb-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setManagingShelves(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a la vista general
              </button>
              <h2 className="font-display text-lg font-bold text-[#111815]">
                Gestión de baldas y productos ({maxPantryShelves} baldas)
              </h2>
            </div>
          </div>

          <div className="space-y-3">
            {Array.from({ length: maxPantryShelves }, (_, idx) => idx + 1).map((shelf) => {
              const shelfItems = itemsOnShelf(shelf);
              return (
                <div
                  key={`pantry-manage-${shelf}`}
                  className="bg-[#FAF7F2] border border-[#E6DFD3] rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#111815] tabular-nums">
                      Balda {shelf} ({shelfItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAddFood('despensa', shelf)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Añadir en balda {shelf}
                    </button>
                  </div>

                  {shelfItems.length === 0 ? (
                    <p className="text-xs text-[#6B7A72]">Balda sin alimentos guardados.</p>
                  ) : (
                    <div className="space-y-2">
                      {shelfItems.map((food) => {
                        const freshness = getFreshnessMeta(food.fechaCaducidad, food.estadoConsumo);
                        const isBusy = busyId === food.id;
                        const isOpened = food.estadoConsumo === 'abierto_parcial';
                        return (
                          <div
                            key={food.id}
                            className="bg-white border border-[#E4EAE6] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {food.fotoUrl && (
                                <img
                                  src={food.fotoUrl}
                                  alt={food.nombreAlimento}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-11 rounded-lg object-cover border border-[#E4EAE6] shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-sm font-semibold text-[#111815] truncate">
                                    {food.nombreAlimento}
                                  </p>
                                  {isOpened && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] shrink-0">
                                      Abierto
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#526058]">
                                  <span
                                    className={`font-medium tabular-nums inline-flex items-center gap-1 ${freshness.textColorClass}`}
                                  >
                                    {freshness.state === 'fresh' ? (
                                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                                    ) : (
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                    )}
                                    {freshness.detailText}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">Caduca: {food.fechaCaducidad}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setPhotoEditingFood(food)}
                                title={
                                  food.fotoUrl ? 'Cambiar foto del producto' : 'Añadir foto al producto'
                                }
                                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                {food.fotoUrl ? 'Foto' : 'Añadir foto'}
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setMovingFood(food)}
                                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                Mover
                              </button>

                              {!isOpened && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleMarkOpened(food)}
                                  title="Consumo parcial (queda resto)"
                                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] text-xs font-semibold text-[#92400E] inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <PackageOpen className="w-3.5 h-3.5" />
                                  Abierto
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleConsume(food)}
                                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Utensils className="w-3.5 h-3.5" />
                                )}
                                Consumir todo
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(food)}
                                aria-label={`Eliminar ${food.nombreAlimento}`}
                                className="min-h-[38px] min-w-[38px] rounded-lg border border-[#D4DDD7] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] text-[#526058] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {movingFood && (
        <MoveFoodModal
          token={token}
          food={movingFood}
          structure={kitchen.configuracionEstructura}
          onClose={() => setMovingFood(null)}
          onMoved={(updatedKitchen, msg) => {
            onKitchenUpdate(updatedKitchen);
            setMovingFood(null);
            onToast(msg, 'success');
          }}
        />
      )}

      {photoEditingFood && (
        <EditFoodPhotoModal
          token={token}
          food={photoEditingFood}
          onClose={() => setPhotoEditingFood(null)}
          onSaved={(updatedKitchen, msg, unlocked) => {
            onKitchenUpdate(updatedKitchen);
            setPhotoEditingFood(null);
            onToast(msg, 'success');
            if (Array.isArray(unlocked)) {
              for (const ach of unlocked) {
                onToast(
                  `Logro #${ach.numero} desbloqueado: ${ach.nombre} · ${ach.recompensaIman}`,
                  'info'
                );
              }
            }
          }}
        />
      )}

      {customizeOpen && (
        <CustomizeModal
          token={token}
          kitchen={kitchen}
          onClose={() => setCustomizeOpen(false)}
          onKitchenUpdate={onKitchenUpdate}
          onToast={onToast}
        />
      )}
    </div>
  );
}
