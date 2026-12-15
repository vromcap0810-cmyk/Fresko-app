import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  DoorOpen,
  Loader2,
  PackageOpen,
  Plus,
  Refrigerator,
  Search,
  Snowflake,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { FoodItem, KitchenState, StorageLocation } from '../types/fresko';
import { formatStorageLocation, getFreshnessMeta } from '../utils/freshness';
import { CustomizeModal } from './CustomizeModal';
import { EditFoodPhotoModal } from './EditFoodPhotoModal';
import { InteractiveKitchenVisual } from './InteractiveKitchenVisual';
import { MoveFoodModal } from './MoveFoodModal';

interface InventoryViewProps {
  token: string;
  kitchen: KitchenState;
  onOpenAddFood: (location?: StorageLocation, shelf?: number) => void;
  onKitchenUpdate: (kitchen: KitchenState) => void;
  onToast: (message: string, variant?: 'info' | 'warning' | 'success') => void;
}

type FilterZone = 'todos' | 'nevera_interior' | 'nevera_puerta' | 'congelador';

export function InventoryView({
  token,
  kitchen,
  onOpenAddFood,
  onKitchenUpdate,
  onToast,
}: InventoryViewProps) {
  const [zone, setZone] = useState<FilterZone>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [movingFood, setMovingFood] = useState<FoodItem | null>(null);
  const [photoEditingFood, setPhotoEditingFood] = useState<FoodItem | null>(null);
  const [checkingFreshness, setCheckingFreshness] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [aiFreshnessNotice, setAiFreshnessNotice] = useState<{
    hayAlerta: boolean;
    mensaje: string;
    afectados: string[];
    abiertosPorRevisar: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const counts = useMemo(() => {
    let nevera = 0;
    let congelador = 0;
    let atRisk = 0;
    for (const item of kitchen.alimentos) {
      if (item.ubicacionAlmacen === 'nevera_interior' || item.ubicacionAlmacen === 'nevera_puerta') {
        nevera++;
      } else if (item.ubicacionAlmacen === 'congelador') {
        congelador++;
      }

      const meta = getFreshnessMeta(item.fechaCaducidad, item.estadoConsumo);
      if (meta.state === 'warning' || meta.state === 'expired') atRisk++;
    }
    return { total: kitchen.alimentos.length, nevera, congelador, atRisk };
  }, [kitchen.alimentos]);

  const fridgeAndFreezerFoods = useMemo(
    () => kitchen.alimentos.filter((item) => item.ubicacionAlmacen !== 'despensa'),
    [kitchen.alimentos]
  );

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fridgeAndFreezerFoods
      .filter((item) => (zone === 'todos' ? true : item.ubicacionAlmacen === zone))
      .filter((item) => (q ? item.nombreAlimento.toLowerCase().includes(q) : true))
      .sort((a, b) => a.fechaCaducidad.localeCompare(b.fechaCaducidad));
  }, [fridgeAndFreezerFoods, zone, searchQuery]);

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
      onToast(`"${food.nombreAlimento}" retirado del inventario.`, 'info');
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckFreshness() {
    if (kitchen.alimentos.length === 0) return;
    setCheckingFreshness(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/check-freshness', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo completar la revisión de frescura.');
        return;
      }
      if (data.kitchen) onKitchenUpdate(data.kitchen);
      const alert = data.aiResult?.alertaCaducidad;
      if (alert) {
        setAiFreshnessNotice({
          hayAlerta: Boolean(alert.hayAlerta),
          mensaje: alert.mensajeNotificacion,
          afectados: Array.isArray(alert.alimentosProximosACaducar)
            ? alert.alimentosProximosACaducar
            : [],
          abiertosPorRevisar: Array.isArray(alert.alimentosAbiertosPorRevisar)
            ? alert.alimentosAbiertosPorRevisar
            : [],
        });
      }
      if (Array.isArray(data.unlockedAchievements)) {
        for (const ach of data.unlockedAchievements) {
          onToast(`Logro #${ach.numero} desbloqueado: ${ach.nombre}`, 'info');
        }
      }
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setCheckingFreshness(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Page title & Freshness check button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111815]">
            Nevera y congelador
          </h1>
          <p className="mt-1 text-sm text-[#526058]">
            Toca la nevera para elegir entre puerta abierta o interior, o abre el congelador directamente.
          </p>
        </div>

        {kitchen.alimentos.length > 0 && (
          <button
            type="button"
            onClick={handleCheckFreshness}
            disabled={checkingFreshness}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {checkingFreshness ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#15803D]" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#15803D]" />
            )}
            {checkingFreshness ? 'Revisando...' : 'Revisar frescura'}
          </button>
        )}
      </div>

      {/* 4-column metric strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">Total guardados</span>
          <span className="mt-1 text-2xl font-bold text-[#111815] tabular-nums block">
            {counts.total}
          </span>
        </div>
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">En nevera</span>
          <span className="mt-1 text-2xl font-bold text-[#111815] tabular-nums block">
            {counts.nevera}
          </span>
        </div>
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">En congelador</span>
          <span className="mt-1 text-2xl font-bold text-[#111815] tabular-nums block">
            {counts.congelador}
          </span>
        </div>
        <div className="bg-white border border-[#E4EAE6] rounded-xl p-4">
          <span className="text-xs text-[#526058] block">Por caducar / caducados</span>
          <span
            className={`mt-1 text-2xl font-bold tabular-nums block ${
              counts.atRisk > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
            }`}
          >
            {counts.atRisk}
          </span>
        </div>
      </div>

      {/* Automatic expiry notice banner */}
      {counts.atRisk > 0 && (
        <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          <div className="text-sm text-[#92400E]">
            <p className="font-semibold">
              {counts.atRisk === 1
                ? 'Tienes 1 alimento próximo a caducar o caducado'
                : `Tienes ${counts.atRisk} alimentos próximos a caducar o caducados`}
            </p>
            <p className="mt-0.5">
              Los alimentos prioritarios aparecen ordenados primero para que los aproveches a
              tiempo.
            </p>
          </div>
        </div>
      )}

      {/* AI freshness inspection output */}
      {aiFreshnessNotice && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            aiFreshnessNotice.hayAlerta
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
          }`}
        >
          {aiFreshnessNotice.hayAlerta ? (
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
          )}
          <div className="text-sm space-y-1">
            <p className="font-semibold">
              {aiFreshnessNotice.hayAlerta
                ? 'Aviso de caducidad detectado'
                : 'Todo el inventario en buen estado'}
            </p>
            <p>{aiFreshnessNotice.mensaje}</p>
            {aiFreshnessNotice.afectados.length > 0 && (
              <p className="text-xs pt-1">
                Próximos a caducar: {aiFreshnessNotice.afectados.join(' · ')}
              </p>
            )}
            {aiFreshnessNotice.abiertosPorRevisar.length > 0 && (
              <p className="text-xs pt-0.5">
                Abiertos pendientes de revisión: {aiFreshnessNotice.abiertosPorRevisar.join(' · ')}
              </p>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Visual & Interactive Refrigerator + Freezer + Pantry */}
      <InteractiveKitchenVisual
        kitchen={kitchen}
        busyId={busyId}
        onAddFoodAt={(loc, shelf) => onOpenAddFood(loc, shelf)}
        onConsumeFood={handleConsume}
        onMarkOpened={handleMarkOpened}
        onMoveFood={(food) => setMovingFood(food)}
        onEditFoodPhoto={(food) => setPhotoEditingFood(food)}
        onOpenCustomize={() => setCustomizeOpen(true)}
      />

      {/* Detailed Searchable List / Cards */}
      <div className="pt-4 border-t border-[#E4EAE6] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            className="inline-flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-xl overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Filtrar por espacio"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'nevera_interior', label: 'Nevera interior' },
                { id: 'nevera_puerta', label: 'Nevera puerta' },
                { id: 'congelador', label: 'Congelador' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={zone === tab.id}
                onClick={() => setZone(tab.id)}
                className={`min-h-[40px] px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  zone === tab.id
                    ? 'bg-white text-[#111815] shadow-xs'
                    : 'text-[#526058] hover:text-[#111815]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#526058] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar alimento..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#D4DDD7] bg-white text-sm text-[#111815] placeholder:text-[#8A968F] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            />
          </div>
        </div>

        {fridgeAndFreezerFoods.length === 0 ? (
          <div className="bg-white border border-[#E4EAE6] rounded-2xl p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center mx-auto">
              <PackageOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="font-display text-xl font-bold text-[#111815]">
                Tu nevera y congelador están vacíos
              </h2>
              <p className="text-sm text-[#526058]">
                Pulsa sobre la nevera o el congelador, o usa «Añadir alimento» para guardar tu
                primer producto con su balda y fecha de caducidad.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAddFood()}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Añadir primer alimento
            </button>
          </div>
        ) : filteredFoods.length === 0 ? (
          <div className="bg-white border border-[#E4EAE6] rounded-2xl p-8 text-center text-sm text-[#526058]">
            No hay alimentos que coincidan con el filtro actual.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredFoods.map((food) => {
              const freshness = getFreshnessMeta(food.fechaCaducidad, food.estadoConsumo);
              const isBusy = busyId === food.id;
              const isOpened = food.estadoConsumo === 'abierto_parcial';

              return (
                <article
                  key={food.id}
                  className="bg-white border border-[#E4EAE6] rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {food.fotoUrl && !brokenImages[food.id] ? (
                      <div className="aspect-4/3 bg-[#F3F6F4] relative overflow-hidden">
                        <img
                          src={food.fotoUrl}
                          alt={food.nombreAlimento}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [food.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className={`aspect-4/3 flex flex-col items-center justify-center gap-2 border-b border-[#E4EAE6] ${
                          food.ubicacionAlmacen === 'congelador'
                            ? 'bg-[#F0F9FF] text-[#0369A1]'
                            : food.ubicacionAlmacen === 'despensa'
                              ? 'bg-[#FFFBEB] text-[#B45309]'
                              : 'bg-[#F0FDF4] text-[#15803D]'
                        }`}
                      >
                        {food.ubicacionAlmacen === 'congelador' ? (
                          <Snowflake className="w-8 h-8" />
                        ) : food.ubicacionAlmacen === 'despensa' ? (
                          <Archive className="w-8 h-8" />
                        ) : food.ubicacionAlmacen === 'nevera_puerta' ? (
                          <DoorOpen className="w-8 h-8" />
                        ) : (
                          <Refrigerator className="w-8 h-8" />
                        )}
                        <span className="text-xs font-medium tabular-nums">
                          {formatStorageLocation(food.ubicacionAlmacen)} ·{' '}
                          {food.ubicacionAlmacen === 'nevera_puerta'
                            ? `Estante ${food.numeroBalda}`
                            : `Balda ${food.numeroBalda}`}
                        </span>
                      </div>
                    )}

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#111815] leading-snug">
                          {food.nombreAlimento}
                        </h3>
                        {isOpened && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] whitespace-nowrap shrink-0">
                            Abierto
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#526058]">
                        <span>{formatStorageLocation(food.ubicacionAlmacen)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {food.ubicacionAlmacen === 'nevera_puerta'
                            ? `Estante ${food.numeroBalda}`
                            : `Balda ${food.numeroBalda}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Caduca: {food.fechaCaducidad}</span>
                        <span aria-hidden="true">·</span>
                        <span>Por {food.addedByName}</span>
                      </div>

                      <div
                        className={`text-sm font-semibold tabular-nums flex items-center gap-1.5 ${freshness.textColorClass}`}
                      >
                        {freshness.state === 'fresh' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {freshness.statusLabel} · {freshness.detailText}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 space-y-2 border-t border-[#F1F5F3]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleConsume(food)}
                        className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Utensils className="w-3.5 h-3.5" />
                        )}
                        Consumir todo
                      </button>

                      {!isOpened && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkOpened(food)}
                          title="Marcar consumo parcial (queda resto)"
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] disabled:opacity-60 text-xs font-semibold text-[#92400E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <PackageOpen className="w-3.5 h-3.5" />
                          Abierto
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setPhotoEditingFood(food)}
                        title={food.fotoUrl ? 'Cambiar foto del producto' : 'Añadir foto al producto'}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {food.fotoUrl ? 'Foto' : 'Añadir foto'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setMovingFood(food)}
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        Mover
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(food)}
                        aria-label={`Eliminar ${food.nombreAlimento}`}
                        title="Retirar sin añadir a la compra"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] text-[#526058] hover:text-[#DC2626] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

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
            const targetId = photoEditingFood.id;
            setBrokenImages((prev) => {
              const next = { ...prev };
              delete next[targetId];
              return next;
            });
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
