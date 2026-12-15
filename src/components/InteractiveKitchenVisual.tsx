import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  PackageOpen,
  Plus,
  Refrigerator,
  SlidersHorizontal,
  Snowflake,
  Utensils,
} from 'lucide-react';
import type { Achievement, FoodItem, KitchenState, StorageLocation } from '../types/fresko';
import { getFreshnessMeta } from '../utils/freshness';
import { MagnetBadgeIcon } from './MagnetBadgeIcon';

interface InteractiveKitchenVisualProps {
  kitchen: KitchenState;
  busyId: string | null;
  onAddFoodAt: (location: StorageLocation, shelf: number) => void;
  onConsumeFood: (food: FoodItem) => void;
  onMarkOpened: (food: FoodItem) => void;
  onMoveFood: (food: FoodItem) => void;
  onEditFoodPhoto: (food: FoodItem) => void;
  onOpenCustomize: () => void;
}

type FridgeViewMode = 'closed' | 'choose' | 'puerta' | 'interior';

export function InteractiveKitchenVisual({
  kitchen,
  busyId,
  onAddFoodAt,
  onConsumeFood,
  onMarkOpened,
  onMoveFood,
  onEditFoodPhoto,
  onOpenCustomize,
}: InteractiveKitchenVisualProps) {
  const [fridgeMode, setFridgeMode] = useState<FridgeViewMode>('closed');
  const [freezerOpen, setFreezerOpen] = useState(false);

  const cfg = kitchen.configuracionEstructura;
  const isGolden = kitchen.esLogroMaestroDorado;
  const anyDoorOpen = fridgeMode !== 'closed' || freezerOpen;

  const doorPlacements =
    kitchen.imanesPuertas && kitchen.imanesPuertas.length > 0
      ? kitchen.imanesPuertas
      : kitchen.imanesPuertaCongelador.map((idLogro) => ({
          idLogro,
          superficie: 'congelador' as const,
        }));

  const resolveMagnet = (idLogro: string): Achievement | undefined =>
    kitchen.logros.find((l) => l.id === idLogro && l.desbloqueado);

  const freezerMagnets = doorPlacements
    .filter((p) => p.superficie === 'congelador')
    .map((p) => resolveMagnet(p.idLogro))
    .filter((l): l is Achievement => Boolean(l));

  const fridgeMagnets = doorPlacements
    .filter((p) => p.superficie === 'nevera')
    .map((p) => resolveMagnet(p.idLogro))
    .filter((l): l is Achievement => Boolean(l));

  function itemsAt(location: StorageLocation, shelf: number) {
    return kitchen.alimentos
      .filter((f) => f.ubicacionAlmacen === location && f.numeroBalda === shelf)
      .sort((a, b) => a.fechaCaducidad.localeCompare(b.fechaCaducidad));
  }

  function countIn(location: StorageLocation) {
    return kitchen.alimentos.filter((f) => f.ubicacionAlmacen === location).length;
  }

  const applianceShellClass = isGolden
    ? 'bg-gradient-to-b from-[#FEF3C7] via-[#FDE68A]/75 to-[#F59E0B]/35 border-[#D97706]'
    : 'bg-[#E6ECE8] border-[#BFCBC3]';

  const closedDoorClass = isGolden
    ? 'bg-gradient-to-br from-[#FEF9C3] via-[#FDE047]/45 to-[#F59E0B]/25 border-[#D97706] hover:border-[#B45309]'
    : 'bg-gradient-to-br from-white via-[#F5F8F6] to-[#E9EFEA] border-[#C5D0C9] hover:border-[#15803D]';

  const handleBarClass = isGolden ? 'bg-[#B45309]' : 'bg-[#8B9A91]';

  // Congelador: sin etiquetas ni nombres encima cuando está cerrado; al tocarlo abre directamente su interior
  const freezerSection = (
    <div
      className={`border-2 rounded-2xl transition-colors ${
        freezerOpen
          ? isGolden
            ? 'bg-[#FFFBEB] border-[#D97706]'
            : 'bg-[#F0F9FF] border-[#BAE6FD]'
          : closedDoorClass
      }`}
    >
      {!freezerOpen ? (
        <button
          type="button"
          onClick={() => setFreezerOpen(true)}
          aria-label="Abrir congelador"
          title="Pulsa para abrir el congelador"
          className="w-full min-h-[136px] p-5 relative flex items-center justify-between gap-4 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#15803D]/35 rounded-2xl"
        >
          {/* Solo imanes decorativos colocados en la puerta del congelador, sin textos encima */}
          <div className="flex-1 flex flex-wrap items-center gap-2.5 pr-4">
            {freezerMagnets.map((mag) => (
              <span
                key={mag.id}
                title={`${mag.recompensaIman} (${mag.nombre})`}
                className="w-9 h-9 rounded-full bg-white border border-[#D4DDD7] shadow-xs flex items-center justify-center"
                style={{ color: mag.colorIman }}
              >
                <MagnetBadgeIcon iconKey={mag.iconoIman} className="w-4 h-4" />
              </span>
            ))}
          </div>

          <div
            className={`w-2.5 h-14 rounded-full shrink-0 transition-transform group-hover:scale-y-105 ${handleBarClass}`}
            aria-hidden="true"
          />
        </button>
      ) : (
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Snowflake className="w-5 h-5 text-[#0369A1]" />
              <h3 className="font-display text-lg font-bold text-[#111815]">
                Congelador ({cfg.baldasCongelador} baldas)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFreezerOpen(false)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#CBD5CF] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <DoorClosed className="w-4 h-4" />
              Cerrar
            </button>
          </div>

          <div className="space-y-2.5">
            {Array.from({ length: cfg.baldasCongelador }, (_, idx) => idx + 1).map((shelf) => (
              <ShelfRow
                key={`freezer-${shelf}`}
                shelfNumber={shelf}
                items={itemsAt('congelador', shelf)}
                busyId={busyId}
                onAdd={() => onAddFoodAt('congelador', shelf)}
                onConsume={onConsumeFood}
                onMarkOpened={onMarkOpened}
                onMove={onMoveFood}
                onEditPhoto={onEditFoodPhoto}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Nevera: sin etiquetas ni nombres encima cuando está cerrada.
  // Al tocar la nevera cerrada -> elegir "Puerta abierta" o "Interior" -> muestra las baldas de esa zona.
  const fridgeSection = (
    <div
      className={`border-2 rounded-2xl transition-colors ${
        fridgeMode !== 'closed'
          ? isGolden
            ? 'bg-[#FFFBEB] border-[#D97706]'
            : 'bg-white border-[#CBD5CF]'
          : closedDoorClass
      }`}
    >
      {fridgeMode === 'closed' && (
        <button
          type="button"
          data-tutorial="fridge-door"
          onClick={() => setFridgeMode('choose')}
          aria-label="Abrir nevera"
          title="Pulsa para abrir la nevera"
          className="w-full min-h-[268px] p-5 relative flex items-start justify-between gap-4 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#15803D]/35 rounded-2xl"
        >
          {/* Solo imanes decorativos colocados en la puerta de la nevera, sin textos encima */}
          <div className="flex-1 flex flex-wrap items-start content-start gap-2.5 pt-2 pr-4">
            {fridgeMagnets.map((mag) => (
              <span
                key={mag.id}
                title={`${mag.recompensaIman} (${mag.nombre})`}
                className="w-9 h-9 rounded-full bg-white border border-[#D4DDD7] shadow-xs flex items-center justify-center"
                style={{ color: mag.colorIman }}
              >
                <MagnetBadgeIcon iconKey={mag.iconoIman} className="w-4 h-4" />
              </span>
            ))}
          </div>

          <div
            className={`w-2.5 h-28 self-center rounded-full shrink-0 transition-transform group-hover:scale-y-105 ${handleBarClass}`}
            aria-hidden="true"
          />
        </button>
      )}

      {fridgeMode === 'choose' && (
        <div className="p-5 sm:p-6 space-y-5 min-h-[268px] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-[#111815]">
              ¿Qué parte de la nevera quieres ver?
            </h3>
            <button
              type="button"
              onClick={() => setFridgeMode('closed')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <DoorClosed className="w-4 h-4" />
              Cerrar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setFridgeMode('puerta')}
              className="min-h-[140px] p-5 rounded-2xl border-2 border-[#D4DDD7] bg-[#F8FAF9] hover:border-[#15803D] hover:bg-[#F0FDF4]/60 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-white border border-[#E4EAE6] text-[#15803D] flex items-center justify-center">
                <DoorOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-base font-bold text-[#111815]">Puerta abierta</p>
                <p className="text-xs text-[#526058] mt-1 tabular-nums">
                  {countIn('nevera_puerta')} alimentos · {cfg.baldasNevera} estantes
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFridgeMode('interior')}
              className="min-h-[140px] p-5 rounded-2xl border-2 border-[#D4DDD7] bg-[#F8FAF9] hover:border-[#15803D] hover:bg-[#F0FDF4]/60 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-white border border-[#E4EAE6] text-[#15803D] flex items-center justify-center">
                <Refrigerator className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-base font-bold text-[#111815]">Interior</p>
                <p className="text-xs text-[#526058] mt-1 tabular-nums">
                  {countIn('nevera_interior')} alimentos · {cfg.baldasNevera} baldas
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {(fridgeMode === 'puerta' || fridgeMode === 'interior') && (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EAE6] pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFridgeMode('choose')}
                aria-label="Volver a elegir puerta o interior"
                className="min-h-[38px] min-w-[38px] rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] flex items-center justify-center text-[#111815] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h3 className="font-display text-lg font-bold text-[#111815]">
                  {fridgeMode === 'puerta'
                    ? `Puerta abierta (${cfg.baldasNevera} estantes)`
                    : `Interior de la nevera (${cfg.baldasNevera} baldas)`}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setFridgeMode(fridgeMode === 'puerta' ? 'interior' : 'puerta')
                }
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D4DDD7] bg-[#F8FAF9] hover:bg-[#EDF2EE] text-xs font-semibold text-[#15803D] cursor-pointer"
              >
                {fridgeMode === 'puerta' ? 'Ver interior' : 'Ver puerta abierta'}
              </button>
              <button
                type="button"
                onClick={() => setFridgeMode('closed')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <DoorClosed className="w-4 h-4" />
                Cerrar
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {Array.from({ length: cfg.baldasNevera }, (_, idx) => idx + 1).map((shelf) => {
              const targetLoc: StorageLocation =
                fridgeMode === 'puerta' ? 'nevera_puerta' : 'nevera_interior';
              return (
                <ShelfRow
                  key={`${fridgeMode}-${shelf}`}
                  shelfNumber={shelf}
                  labelPrefix={fridgeMode === 'puerta' ? 'Estante' : 'Balda'}
                  items={itemsAt(targetLoc, shelf)}
                  busyId={busyId}
                  onAdd={() => onAddFoodAt(targetLoc, shelf)}
                  onConsume={onConsumeFood}
                  onMarkOpened={onMarkOpened}
                  onMove={onMoveFood}
                  onEditPhoto={onEditFoodPhoto}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#111815]">
            Tu nevera y congelador
          </h2>
          <p className="text-xs text-[#526058]">
            Toca cualquier puerta para abrirla o configura baldas e imanes en «Personalizar».
          </p>
        </div>

        <button
          type="button"
          data-tutorial="personalizar-btn"
          onClick={onOpenCustomize}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-semibold text-[#111815] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#15803D]" />
          Personalizar
        </button>
      </div>

      {/* Standing Refrigerator + Freezer Cabinet */}
      <div
        className={`mx-auto transition-all duration-200 ${
          anyDoorOpen ? 'max-w-2xl' : 'max-w-sm'
        }`}
      >
        <div
          className={`border-2 rounded-[28px] p-3 space-y-2.5 shadow-sm transition-colors ${applianceShellClass}`}
        >
          {cfg.posicionCongelador === 'arriba' ? (
            <>
              {freezerSection}
              {fridgeSection}
            </>
          ) : (
            <>
              {fridgeSection}
              {freezerSection}
            </>
          )}
        </div>

        {/* Subtle feet under the standing fridge silhouette */}
        <div className="flex items-center justify-between px-8" aria-hidden="true">
          <div className={`w-6 h-2 rounded-b-md ${isGolden ? 'bg-[#B45309]' : 'bg-[#8B9A91]'}`} />
          <div className={`w-6 h-2 rounded-b-md ${isGolden ? 'bg-[#B45309]' : 'bg-[#8B9A91]'}`} />
        </div>
      </div>
    </section>
  );
}

function ShelfRow({
  shelfNumber,
  labelPrefix = 'Balda',
  items,
  busyId,
  onAdd,
  onConsume,
  onMarkOpened,
  onMove,
  onEditPhoto,
}: {
  shelfNumber: number;
  labelPrefix?: string;
  items: FoodItem[];
  busyId: string | null;
  onAdd: () => void;
  onConsume: (food: FoodItem) => void;
  onMarkOpened: (food: FoodItem) => void;
  onMove: (food: FoodItem) => void;
  onEditPhoto: (food: FoodItem) => void;
}) {
  return (
    <div className="bg-[#F8FAF9] border border-[#E4EAE6] rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#526058] tabular-nums">
          {labelPrefix} {shelfNumber}
        </span>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#F0FDF4] hover:bg-[#DCFCE7] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Añadir
        </button>
      </div>

      {items.length > 0 && (
        <div className="space-y-1.5">
          {items.map((food) => {
            const freshness = getFreshnessMeta(food.fechaCaducidad, food.estadoConsumo);
            const isBusy = busyId === food.id;
            const isOpened = food.estadoConsumo === 'abierto_parcial';
            return (
              <div
                key={food.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-[#ECEFED]"
              >
                <div className="min-w-0 flex-1 flex items-center gap-2.5">
                  {food.fotoUrl && (
                    <img
                      src={food.fotoUrl}
                      alt={food.nombreAlimento}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover border border-[#E4EAE6] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-[#111815] truncate">
                        {food.nombreAlimento}
                      </p>
                      {isOpened && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] shrink-0">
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

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onEditPhoto(food)}
                    title={food.fotoUrl ? 'Cambiar foto del alimento' : 'Añadir foto al alimento'}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] disabled:opacity-60 text-[11px] font-semibold text-[#111815] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                    {food.fotoUrl ? 'Foto' : '+ Foto'}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onMove(food)}
                    title={`Mover ${food.nombreAlimento} a otra balda o espacio`}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] disabled:opacity-60 text-[11px] font-semibold text-[#111815] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    Mover
                  </button>

                  {!isOpened && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onMarkOpened(food)}
                      title="Consumo parcial (queda resto)"
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] disabled:opacity-60 text-[11px] font-semibold text-[#92400E] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PackageOpen className="w-3 h-3" />
                      Abierto
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onConsume(food)}
                    title={`Consumir todo (${food.nombreAlimento})`}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Utensils className="w-3 h-3" />
                    Consumir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
