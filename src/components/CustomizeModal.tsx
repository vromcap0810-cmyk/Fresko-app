import { useState, type FormEvent } from 'react';
import { Crown, Loader2, Lock, X } from 'lucide-react';
import type {
  DoorMagnetPlacement,
  DoorSurface,
  FreezerPosition,
  KitchenState,
} from '../types/fresko';
import { MagnetBadgeIcon } from './MagnetBadgeIcon';

interface CustomizeModalProps {
  token: string;
  kitchen: KitchenState;
  onClose: () => void;
  onKitchenUpdate: (kitchen: KitchenState) => void;
  onToast: (message: string, variant?: 'info' | 'warning' | 'success') => void;
}

export function CustomizeModal({
  token,
  kitchen,
  onClose,
  onKitchenUpdate,
  onToast,
}: CustomizeModalProps) {
  const [tab, setTab] = useState<'estructura' | 'imanes'>('estructura');

  const cfg = kitchen.configuracionEstructura;
  const [baldasNevera, setBaldasNevera] = useState(cfg.baldasNevera);
  const [baldasCongelador, setBaldasCongelador] = useState(cfg.baldasCongelador);
  const [baldasDespensa, setBaldasDespensa] = useState(cfg.baldasDespensa);
  const [posicionCongelador, setPosicionCongelador] = useState<FreezerPosition>(
    cfg.posicionCongelador
  );

  const initialMagnets: DoorMagnetPlacement[] =
    kitchen.imanesPuertas && kitchen.imanesPuertas.length > 0
      ? kitchen.imanesPuertas
      : kitchen.imanesPuertaCongelador.map((idLogro) => ({
          idLogro,
          superficie: 'congelador',
        }));

  const [selectedMagnets, setSelectedMagnets] = useState<DoorMagnetPlacement[]>(initialMagnets);
  const [lockedNotice, setLockedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const individualAchievements = kitchen.logros.filter((l) => !l.esMaestroDorado);
  const masterAchievement = kitchen.logros.find((l) => l.esMaestroDorado);

  async function handleSaveStructure(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (baldasNevera < 1 || baldasNevera > 10) {
      setErrorMsg('La nevera permite entre 1 y 10 baldas como máximo.');
      return;
    }
    if (baldasCongelador < 1 || baldasCongelador > 10) {
      setErrorMsg('El congelador permite entre 1 y 10 baldas como máximo.');
      return;
    }
    if (baldasDespensa < 1 || baldasDespensa > 15) {
      setErrorMsg('La despensa permite entre 1 y 15 baldas como máximo.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/kitchen/structure', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          baldasNevera,
          baldasCongelador,
          baldasDespensa,
          posicionCongelador,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo guardar la configuración.');
        return;
      }
      onKitchenUpdate(data.kitchen);
      onToast('Configuración de la cocina guardada.', 'success');
      if (Array.isArray(data.unlockedAchievements)) {
        for (const ach of data.unlockedAchievements) {
          onToast(`Logro #${ach.numero} desbloqueado: ${ach.nombre}`, 'info');
        }
      }
      onClose();
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  function handleSetMagnetSurface(
    id: string,
    surface: DoorSurface,
    desbloqueado: boolean,
    requisito: string
  ) {
    setLockedNotice('');
    setErrorMsg('');
    if (!desbloqueado) {
      setLockedNotice(`Imán bloqueado. Requisito: ${requisito}`);
      return;
    }
    setSelectedMagnets((prev) => {
      const current = prev.find((item) => item.idLogro === id);
      if (current && current.superficie === surface) {
        return prev.filter((item) => item.idLogro !== id);
      }
      const without = prev.filter((item) => item.idLogro !== id);
      return [...without, { idLogro: id, superficie: surface }];
    });
  }

  async function handleSaveMagnets() {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/kitchen/magnets', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ imanesPuertas: selectedMagnets }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudieron guardar los imanes.');
        return;
      }
      onKitchenUpdate(data.kitchen);
      onToast('Imanes de congelador y nevera actualizados.', 'success');
      if (Array.isArray(data.unlockedAchievements)) {
        for (const ach of data.unlockedAchievements) {
          onToast(`Logro #${ach.numero} desbloqueado: ${ach.nombre}`, 'info');
        }
      }
      onClose();
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
    >
      <div className="w-full sm:max-w-2xl bg-white border border-[#E4EAE6] rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-[#D4DDD7] rounded-full mx-auto mt-3" />

        <div className="px-6 py-4 border-b border-[#E4EAE6] flex items-center justify-between gap-4">
          <h2 id="customize-title" className="font-display text-xl font-bold text-[#111815]">
            Personalizar cocina
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar personalizar"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#526058] hover:bg-[#F3F6F4] hover:text-[#111815] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-6 pt-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('estructura');
                setErrorMsg('');
                setLockedNotice('');
              }}
              className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                tab === 'estructura'
                  ? 'bg-white text-[#111815] shadow-xs'
                  : 'text-[#526058] hover:text-[#111815]'
              }`}
            >
              Baldas y congelador
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('imanes');
                setErrorMsg('');
                setLockedNotice('');
              }}
              className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                tab === 'imanes'
                  ? 'bg-white text-[#111815] shadow-xs'
                  : 'text-[#526058] hover:text-[#111815]'
              }`}
            >
              Imanes en puertas ({selectedMagnets.length})
            </button>
          </div>
        </div>

        {tab === 'estructura' ? (
          <form onSubmit={handleSaveStructure} className="p-6 space-y-5 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="baldasNevera"
                  className="block text-sm font-medium text-[#111815] mb-1.5"
                >
                  Baldas nevera (1–10)
                </label>
                <input
                  id="baldasNevera"
                  type="number"
                  min={1}
                  max={10}
                  value={baldasNevera}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(10, Number(e.target.value) || 1));
                    setBaldasNevera(val);
                    setErrorMsg('');
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
                />
              </div>

              <div>
                <label
                  htmlFor="baldasCongelador"
                  className="block text-sm font-medium text-[#111815] mb-1.5"
                >
                  Baldas congelador (1–10)
                </label>
                <input
                  id="baldasCongelador"
                  type="number"
                  min={1}
                  max={10}
                  value={baldasCongelador}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(10, Number(e.target.value) || 1));
                    setBaldasCongelador(val);
                    setErrorMsg('');
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
                />
              </div>

              <div>
                <label
                  htmlFor="baldasDespensa"
                  className="block text-sm font-medium text-[#111815] mb-1.5"
                >
                  Baldas despensa (1–15)
                </label>
                <input
                  id="baldasDespensa"
                  type="number"
                  min={1}
                  max={15}
                  value={baldasDespensa}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(15, Number(e.target.value) || 1));
                    setBaldasDespensa(val);
                    setErrorMsg('');
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="posicionCongelador"
                className="block text-sm font-medium text-[#111815] mb-1.5"
              >
                Posición del congelador respecto a la nevera
              </label>
              <select
                id="posicionCongelador"
                value={posicionCongelador}
                onChange={(e) => setPosicionCongelador(e.target.value as FreezerPosition)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
              >
                <option value="arriba">Arriba de la nevera</option>
                <option value="abajo">Debajo de la nevera</option>
              </select>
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
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Guardar cambios
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {masterAchievement && (
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  kitchen.esLogroMaestroDorado
                    ? 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]'
                    : 'bg-[#F8FAF9] border-[#E4EAE6] text-[#526058]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Crown
                    className={`w-5 h-5 shrink-0 ${
                      kitchen.esLogroMaestroDorado ? 'text-[#D97706]' : 'text-[#8A968F]'
                    }`}
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-[#111815]">
                      Logro Maestro #51: {masterAchievement.nombre}
                    </p>
                    <p>{masterAchievement.descripcion}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold tabular-nums whitespace-nowrap">
                  {individualAchievements.filter((a) => a.desbloqueado).length}/50
                </span>
              </div>
            )}

            {lockedNotice && (
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-medium text-[#92400E]">
                {lockedNotice}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526058]">
              <span>
                Elige en qué puerta colocar cada imán desbloqueado (pulsa de nuevo para retirarlo).
              </span>
              <span className="font-semibold text-[#111815] tabular-nums">
                Congelador: {selectedMagnets.filter((m) => m.superficie === 'congelador').length} ·
                Nevera: {selectedMagnets.filter((m) => m.superficie === 'nevera').length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
              {individualAchievements.map((ach) => {
                const placement = selectedMagnets.find((m) => m.idLogro === ach.id);
                const onFreezer = placement?.superficie === 'congelador';
                const onFridge = placement?.superficie === 'nevera';
                return (
                  <div
                    key={ach.id}
                    onClick={() => {
                      if (!ach.desbloqueado) {
                        setLockedNotice(`Imán bloqueado. Requisito: ${ach.descripcion}`);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2.5 transition-colors ${
                      !ach.desbloqueado
                        ? 'bg-[#F8FAF9] border-[#E4EAE6] opacity-75 cursor-pointer'
                        : placement
                          ? 'bg-[#F0FDF4] border-[#15803D]'
                          : 'bg-white border-[#D4DDD7]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-full border border-[#D4DDD7] bg-white flex items-center justify-center shrink-0"
                        style={{ color: ach.desbloqueado ? ach.colorIman : '#9CA3AF' }}
                      >
                        {ach.desbloqueado ? (
                          <MagnetBadgeIcon iconKey={ach.iconoIman} className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111815] truncate">
                          #{ach.numero} · {ach.recompensaIman}
                        </p>
                        <p className="text-[11px] text-[#526058] truncate">
                          {ach.desbloqueado ? ach.nombre : `Requisito: ${ach.descripcion}`}
                        </p>
                      </div>
                    </div>

                    {ach.desbloqueado && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetMagnetSurface(
                              ach.id,
                              'congelador',
                              ach.desbloqueado,
                              ach.descripcion
                            );
                          }}
                          className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            onFreezer
                              ? 'bg-[#15803D] border-[#15803D] text-white'
                              : 'bg-white border-[#D4DDD7] text-[#111815] hover:bg-[#F3F6F4]'
                          }`}
                        >
                          {onFreezer ? '✓ Congelador' : 'Congelador'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetMagnetSurface(
                              ach.id,
                              'nevera',
                              ach.desbloqueado,
                              ach.descripcion
                            );
                          }}
                          className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            onFridge
                              ? 'bg-[#15803D] border-[#15803D] text-white'
                              : 'bg-white border-[#D4DDD7] text-[#111815] hover:bg-[#F3F6F4]'
                          }`}
                        >
                          {onFridge ? '✓ Nevera' : 'Nevera'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E4EAE6]">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveMagnets}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Guardar imanes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
