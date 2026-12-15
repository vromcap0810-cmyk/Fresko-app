import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Loader2, Upload, X } from 'lucide-react';
import type { KitchenState, StorageLocation, StructureConfig } from '../types/fresko';
import {
  getMaxShelvesForLocation,
  getTodayISO,
  readAndValidateImageFile,
} from '../utils/freshness';

interface AddFoodModalProps {
  token: string;
  structure: StructureConfig;
  initialLocation?: StorageLocation;
  initialShelf?: number;
  onClose: () => void;
  onAdded: (kitchen: KitchenState, alertMsg?: string, unlockedNames?: string[]) => void;
}

export function AddFoodModal({
  token,
  structure,
  initialLocation = 'nevera_interior',
  initialShelf = 1,
  onClose,
  onAdded,
}: AddFoodModalProps) {
  const [nombreAlimento, setNombreAlimento] = useState('');
  const [ubicacionAlmacen, setUbicacionAlmacen] = useState<StorageLocation>(initialLocation);
  const [numeroBalda, setNumeroBalda] = useState<number>(() => {
    const max = getMaxShelvesForLocation(initialLocation, structure);
    return Math.max(1, Math.min(max, initialShelf));
  });
  const [fechaCaducidad, setFechaCaducidad] = useState(getTodayISO());
  const [fotoData, setFotoData] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const maxShelves = getMaxShelvesForLocation(ubicacionAlmacen, structure);
  const todayISO = getTodayISO();

  function handleLocationChange(nextLoc: StorageLocation) {
    setUbicacionAlmacen(nextLoc);
    const nextMax = getMaxShelvesForLocation(nextLoc, structure);
    if (numeroBalda > nextMax) {
      setNumeroBalda(1);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const validated = await readAndValidateImageFile(file);
      setFotoData(validated);
    } catch (err) {
      setFotoData(null);
      setErrorMsg(err instanceof Error ? err.message : 'Imagen no válida.');
    }
  }

  function validateFields(): string | null {
    const cleanName = nombreAlimento.trim();
    if (!cleanName || cleanName.length > 60) {
      return 'El nombre del alimento es obligatorio y debe tener entre 1 y 60 caracteres.';
    }
    if (
      !['nevera_interior', 'nevera_puerta', 'congelador', 'despensa'].includes(ubicacionAlmacen)
    ) {
      return 'Falta seleccionar una ubicación válida.';
    }
    if (!Number.isInteger(numeroBalda) || numeroBalda < 1 || numeroBalda > maxShelves) {
      return `Falta seleccionar una balda válida (entre 1 y ${maxShelves}).`;
    }
    if (
      !fechaCaducidad ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fechaCaducidad) ||
      Number.isNaN(Date.parse(`${fechaCaducidad}T00:00:00Z`)) ||
      fechaCaducidad < todayISO
    ) {
      return 'Introduce una fecha de caducidad válida en el futuro.';
    }
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const err = validateFields();
    if (err) {
      setErrorMsg(err);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/foods', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombreAlimento: nombreAlimento.trim(),
          ubicacionAlmacen,
          numeroBalda,
          fechaCaducidad,
          ...(fotoData
            ? {
                alimentoFotoBase64: fotoData.base64,
                alimentoFotoMime: fotoData.mimeType,
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo registrar el alimento.');
        return;
      }
      const alertInfo = data.alertaCaducidad ?? data.aiResult?.alertaCaducidad;
      const alertMsg = alertInfo?.hayAlerta ? alertInfo.mensajeNotificacion : undefined;
      const unlockedNames = Array.isArray(data.unlockedAchievements)
        ? data.unlockedAchievements.map(
            (a: { numero: number; nombre: string }) => `#${a.numero} ${a.nombre}`
          )
        : [];
      onAdded(data.kitchen, alertMsg, unlockedNames);
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-food-title"
    >
      <div className="w-full sm:max-w-lg bg-white border border-[#E4EAE6] rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-[#D4DDD7] rounded-full mx-auto mt-3" />

        <div className="px-6 py-4 border-b border-[#E4EAE6] flex items-center justify-between gap-4">
          <h2 id="add-food-title" className="font-display text-xl font-bold text-[#111815]">
            Añadir alimento
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar ventana"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526058] hover:bg-[#F3F6F4] hover:text-[#111815] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Foto del alimento (opcional) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-[#111815]">
                Fotografía del alimento (opcional)
              </label>
              {fotoData && (
                <button
                  type="button"
                  onClick={() => setFotoData(null)}
                  className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                >
                  Quitar foto
                </button>
              )}
            </div>
            <label
              htmlFor="alimentoFoto"
              className="block border border-dashed border-[#C7D3CC] hover:border-[#15803D] rounded-xl p-4 bg-[#F8FAF9] transition-colors cursor-pointer"
            >
              {fotoData ? (
                <div className="flex items-center gap-4">
                  <img
                    src={fotoData.previewUrl}
                    alt="Vista previa del alimento"
                    className="w-20 h-20 rounded-lg object-cover border border-[#E4EAE6] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#111815]">Imagen cargada</p>
                    <p className="text-xs text-[#526058] mt-0.5">
                      Pulsa aquí para cambiar la fotografía
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-3 flex flex-col items-center text-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E4EAE6] flex items-center justify-center text-[#15803D]">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-medium text-[#111815] inline-flex items-center gap-1.5">
                      <Upload className="w-4 h-4" />
                      Subir foto o usar cámara
                    </span>
                    <p className="text-xs text-[#526058] mt-0.5">
                      Opcional · Formatos JPG, PNG o WEBP · Máximo 5 MB
                    </p>
                  </div>
                </div>
              )}
              <input
                id="alimentoFoto"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {/* Nombre del alimento */}
          <div>
            <label htmlFor="nombreAlimento" className="block text-sm font-medium text-[#111815] mb-1.5">
              Nombre del alimento
            </label>
            <input
              id="nombreAlimento"
              type="text"
              maxLength={60}
              value={nombreAlimento}
              onChange={(e) => {
                setNombreAlimento(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ej. Yogur natural, Pechuga de pollo, Tomates..."
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] placeholder:text-[#8A968F] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Ubicación */}
            <div>
              <label
                htmlFor="ubicacionAlmacen"
                className="block text-sm font-medium text-[#111815] mb-1.5"
              >
                Espacio
              </label>
              <select
                id="ubicacionAlmacen"
                value={ubicacionAlmacen}
                onChange={(e) => handleLocationChange(e.target.value as StorageLocation)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              >
                <option value="nevera_interior">Nevera (interior)</option>
                <option value="nevera_puerta">Nevera (puerta)</option>
                <option value="congelador">Congelador</option>
                <option value="despensa">Despensa</option>
              </select>
            </div>

            {/* Número de balda / estante */}
            <div>
              <label
                htmlFor="numeroBalda"
                className="block text-sm font-medium text-[#111815] mb-1.5"
              >
                {ubicacionAlmacen === 'nevera_puerta' ? 'Estante de puerta' : 'Número de balda'}
              </label>
              <select
                id="numeroBalda"
                value={numeroBalda}
                onChange={(e) => setNumeroBalda(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              >
                {Array.from({ length: maxShelves }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={n}>
                    {ubicacionAlmacen === 'nevera_puerta' ? `Estante ${n}` : `Balda ${n}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fecha de caducidad (obligatoria, futura >= hoy) */}
          <div>
            <label
              htmlFor="fechaCaducidad"
              className="block text-sm font-medium text-[#111815] mb-1.5"
            >
              Fecha de caducidad
            </label>
            <input
              id="fechaCaducidad"
              type="date"
              min={todayISO}
              value={fechaCaducidad}
              onChange={(e) => {
                setFechaCaducidad(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E4EAE6]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-semibold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Guardando...' : 'Guardar alimento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
