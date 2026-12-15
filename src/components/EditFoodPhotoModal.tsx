import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, ImagePlus, Loader2, Upload, X } from 'lucide-react';
import type { Achievement, FoodItem, KitchenState } from '../types/fresko';
import { formatStorageLocation, readAndValidateImageFile } from '../utils/freshness';

interface EditFoodPhotoModalProps {
  token: string;
  food: FoodItem;
  onClose: () => void;
  onSaved: (
    kitchen: KitchenState,
    message: string,
    unlockedAchievements?: Achievement[]
  ) => void;
}

export function EditFoodPhotoModal({
  token,
  food,
  onClose,
  onSaved,
}: EditFoodPhotoModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fotoBase64, setFotoBase64] = useState<string | null>(null);
  const [fotoMime, setFotoMime] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(food.fotoUrl ?? null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await readAndValidateImageFile(file);
      setFotoBase64(result.base64);
      setFotoMime(result.mimeType);
      setPreviewUrl(result.previewUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Archivo de imagen no válido.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!fotoBase64 || !fotoMime) {
      setErrorMsg('Selecciona una fotografía JPG, PNG o WEBP antes de guardar.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/foods/${food.id}/photo`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          alimentoFotoBase64: fotoBase64,
          alimentoFotoMime: fotoMime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo guardar la fotografía.');
        return;
      }
      const actionLabel = food.fotoUrl ? 'actualizada' : 'añadida';
      onSaved(
        data.kitchen,
        `Fotografía ${actionLabel} en "${food.nombreAlimento}".`,
        Array.isArray(data.unlockedAchievements) ? data.unlockedAchievements : []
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
      aria-labelledby="edit-photo-title"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E4EAE6] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4EAE6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-[#15803D] shrink-0" />
            <h2 id="edit-photo-title" className="font-display text-lg font-bold text-[#111815] truncate">
              {food.fotoUrl ? 'Cambiar foto del producto' : 'Añadir foto al producto'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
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
              {formatStorageLocation(food.ubicacionAlmacen)} ·{' '}
              {food.ubicacionAlmacen === 'nevera_puerta'
                ? `Estante ${food.numeroBalda}`
                : `Balda ${food.numeroBalda}`}
            </p>
          </div>

          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="rounded-2xl border border-[#E4EAE6] overflow-hidden bg-[#F8FAF9]">
                <img
                  src={previewUrl}
                  alt={food.nombreAlimento}
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-cover"
                />
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-[#D4DDD7] bg-[#F8FAF9] p-6 text-center space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E4EAE6] text-[#15803D] flex items-center justify-center mx-auto">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <p className="text-xs text-[#526058]">
                  Este alimento aún no tiene fotografía asociada.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-semibold text-[#111815] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#15803D]" />
              {previewUrl ? 'Elegir otra imagen (JPG, PNG, WEBP · máx. 5 MB)' : 'Seleccionar fotografía (JPG, PNG, WEBP · máx. 5 MB)'}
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
              disabled={saving || !fotoBase64}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Guardando...' : 'Guardar fotografía'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
