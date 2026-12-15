import { useState, type FormEvent } from 'react';
import { ArrowRightLeft, Loader2, X } from 'lucide-react';
import type { FoodItem, KitchenState, StorageLocation, StructureConfig } from '../types/fresko';
import { formatStorageLocation, getMaxShelvesForLocation } from '../utils/freshness';

interface MoveFoodModalProps {
  token: string;
  food: FoodItem;
  structure: StructureConfig;
  onClose: () => void;
  onMoved: (kitchen: KitchenState, message: string) => void;
}

const LOCATIONS: Array<{ id: StorageLocation; label: string }> = [
  { id: 'nevera_interior', label: 'Nevera (interior)' },
  { id: 'nevera_puerta', label: 'Nevera (puerta)' },
  { id: 'congelador', label: 'Congelador' },
  { id: 'despensa', label: 'Despensa' },
];

export function MoveFoodModal({
  token,
  food,
  structure,
  onClose,
  onMoved,
}: MoveFoodModalProps) {
  const [ubicacion, setUbicacion] = useState<StorageLocation>(food.ubicacionAlmacen);
  const [balda, setBalda] = useState<number>(food.numeroBalda);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const maxShelves = getMaxShelvesForLocation(ubicacion, structure);

  function handleLocationChange(nextLoc: StorageLocation) {
    setUbicacion(nextLoc);
    const nextMax = getMaxShelvesForLocation(nextLoc, structure);
    if (balda > nextMax) {
      setBalda(nextMax);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (ubicacion === food.ubicacionAlmacen && balda === food.numeroBalda) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/foods/${food.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ubicacionAlmacen: ubicacion,
          numeroBalda: balda,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo mover el alimento.');
        return;
      }
      const shelfLabel = ubicacion === 'nevera_puerta' ? `estante ${balda}` : `balda ${balda}`;
      onMoved(
        data.kitchen,
        `"${food.nombreAlimento}" movido a ${formatStorageLocation(ubicacion)} (${shelfLabel}).`
      );
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-food-title"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E4EAE6] rounded-2xl w-full max-w-md shadow-xl">
        <div className="px-6 py-4 border-b border-[#E4EAE6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <ArrowRightLeft className="w-4 h-4 text-[#15803D] shrink-0" />
            <h2 id="move-food-title" className="font-display text-lg font-bold text-[#111815] truncate">
              Mover alimento
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#526058] hover:bg-[#F3F6F4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="p-3.5 rounded-xl bg-[#F8FAF9] border border-[#E4EAE6]">
            <p className="text-sm font-semibold text-[#111815]">{food.nombreAlimento}</p>
            <p className="text-xs text-[#526058] mt-0.5 tabular-nums">
              Ubicación actual: {formatStorageLocation(food.ubicacionAlmacen)} ·{' '}
              {food.ubicacionAlmacen === 'nevera_puerta'
                ? `Estante ${food.numeroBalda}`
                : `Balda ${food.numeroBalda}`}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="move-location"
                className="block text-sm font-medium text-[#111815] mb-1.5"
              >
                Nuevo compartimento
              </label>
              <select
                id="move-location"
                value={ubicacion}
                onChange={(e) => handleLocationChange(e.target.value as StorageLocation)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-sm text-[#111815] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="move-shelf"
                className="block text-sm font-medium text-[#111815] mb-1.5"
              >
                {ubicacion === 'nevera_puerta' ? 'Nuevo estante' : 'Nueva balda'}
              </label>
              <select
                id="move-shelf"
                value={balda}
                onChange={(e) => setBalda(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-sm text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              >
                {Array.from({ length: maxShelves }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={n}>
                    {ubicacion === 'nevera_puerta' ? `Estante ${n}` : `Balda ${n}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {saving ? 'Moviendo...' : 'Guardar ubicación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
