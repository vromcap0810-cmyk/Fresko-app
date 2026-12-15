import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Copy,
  Crown,
  HelpCircle,
  Loader2,
  LogOut,
  Users,
} from 'lucide-react';
import type { FamilyMember, KitchenState } from '../types/fresko';

interface FamilyKitchenViewProps {
  token: string;
  currentMemberId: string;
  kitchen: KitchenState;
  onLeftKitchen: (mensaje: string) => void;
  onReplayTutorial: () => void;
}

export function FamilyKitchenView({
  token,
  currentMemberId,
  kitchen,
  onLeftKitchen,
  onReplayTutorial,
}: FamilyKitchenViewProps) {
  const [copied, setCopied] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const currentMember = kitchen.miembros.find((m) => m.id === currentMemberId);
  const isAdmin = currentMember?.rol === 'administrador';

  const otherMembers = kitchen.miembros
    .filter((m) => m.id !== currentMemberId)
    .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());

  const nextAdminCandidate: FamilyMember | undefined = otherMembers[0];

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(kitchen.codigoCocina);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleConfirmLeave() {
    setLeaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/kitchens/leave', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo salir de la cocina.');
        return;
      }
      onLeftKitchen(data.mensaje);
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setLeaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111815]">
            Familia y cocina compartida
          </h1>
          <p className="mt-1 text-sm text-[#526058]">
            Comparte tu código para invitar a familiares, consulta sus títulos de logros y gestiona
            tu acceso.
          </p>
        </div>

        <button
          type="button"
          onClick={onReplayTutorial}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-[#15803D]" />
          Ver tutorial
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Kitchen code + Family list */}
        <div className="lg:col-span-7 space-y-6">
          {/* Kitchen Code Section */}
          <section className="bg-white border border-[#E4EAE6] rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111815]">
                Código de tu cocina digital
              </h2>
              <p className="text-sm text-[#526058] mt-0.5">
                Cualquier familiar que introduzca este código en «Agregar una cocina» accederá en
                tiempo real.
              </p>
            </div>

            <div className="bg-[#F8FAF9] border border-[#E4EAE6] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="font-mono text-2xl font-semibold tracking-[0.2em] text-[#111815] tabular-nums select-all">
                {kitchen.codigoCocina}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado' : 'Copiar código'}
              </button>
            </div>
          </section>

          {/* Family Members List with unlocked achievement titles/descriptions */}
          <section className="bg-white border border-[#E4EAE6] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4EAE6] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#15803D]" />
                <h2 className="font-display text-lg font-bold text-[#111815]">
                  Lista de familia ({kitchen.miembros.length})
                </h2>
              </div>
            </div>

            <ul className="divide-y divide-[#F1F5F3]">
              {kitchen.miembros.map((m) => {
                const isSelf = m.id === currentMemberId;
                const badges = m.insigniasFamilia ?? [];
                return (
                  <li key={m.id} className="px-6 py-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#111815]">
                          {m.nombreUsuario}
                        </span>
                        {isSelf && <span className="text-xs text-[#15803D] font-medium">(Tú)</span>}
                      </div>
                      <div className="text-xs text-[#526058] flex flex-wrap items-center gap-x-2">
                        <span>{m.rol === 'administrador' ? 'Administrador' : 'Miembro'}</span>
                        {m.tituloActivo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#111815]">{m.tituloActivo}</span>
                          </>
                        )}
                      </div>
                      {badges.length > 0 && (
                        <p className="text-xs text-[#526058] leading-relaxed">
                          Títulos obtenidos: {badges.join(' · ')}
                        </p>
                      )}
                    </div>

                    {m.rol === 'administrador' && (
                      <span
                        title="Administrador de la cocina"
                        className="text-xs font-medium text-[#15803D] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        Admin
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Leave Kitchen */}
          <section className="bg-white border border-[#E4EAE6] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#111815]">
                Cambiar o abandonar cocina
              </h2>
              <p className="text-sm text-[#526058] mt-0.5">
                Si quieres crear otra cocina o unirte a una distinta, quita primero esta cocina del
                dispositivo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLeaveModalOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-sm font-semibold text-[#DC2626] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Quitar cocina
            </button>
          </section>
        </div>

        {/* Right: Notifications Feed */}
        <section className="lg:col-span-5 bg-white border border-[#E4EAE6] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4EAE6] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#15803D]" />
            <h2 className="font-display text-lg font-bold text-[#111815]">
              Actividad reciente
            </h2>
          </div>

          {kitchen.notificaciones.length === 0 ? (
            <div className="p-6 text-sm text-[#526058]">No hay notificaciones recientes.</div>
          ) : (
            <ul className="divide-y divide-[#F1F5F3] max-h-[480px] overflow-y-auto">
              {kitchen.notificaciones.map((notif) => (
                <li key={notif.id} className="px-6 py-3.5 space-y-1">
                  <p className="text-sm text-[#111815] leading-snug">{notif.mensaje}</p>
                  <p className="text-xs text-[#526058] tabular-nums">
                    {new Date(notif.createdAt).toLocaleString('es-ES', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Confirmation Modal for "Quitar cocina" */}
      {leaveModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-kitchen-title"
        >
          <div className="w-full max-w-md bg-white border border-[#E4EAE6] rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 id="leave-kitchen-title" className="font-display text-lg font-bold text-[#111815]">
                  ¿Seguro que deseas quitar esta cocina?
                </h2>
                {isAdmin ? (
                  nextAdminCandidate ? (
                    <p className="text-sm text-[#526058] leading-relaxed">
                      Eres el administrador de esta cocina. Al salir, se te eliminará de la lista de
                      familia, perderás el acceso y el rango de administrador pasará automáticamente
                      a <strong className="text-[#111815]">{nextAdminCandidate.nombreUsuario}</strong>{' '}
                      (el miembro con mayor antigüedad).
                    </p>
                  ) : (
                    <p className="text-sm text-[#991B1B] leading-relaxed">
                      Eres el administrador y no queda ningún otro usuario en la familia. Si sales
                      ahora, esta cocina digital y todos sus alimentos se eliminarán para siempre.
                    </p>
                  )
                ) : (
                  <p className="text-sm text-[#526058] leading-relaxed">
                    Se te eliminará de la lista de familia y perderás el acceso a esta cocina
                    compartida. Podrás crear una nueva o unirte con otro código.
                  </p>
                )}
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

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E4EAE6]">
              <button
                type="button"
                disabled={leaving}
                onClick={() => setLeaveModalOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={leaving}
                onClick={handleConfirmLeave}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {leaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isAdmin && !nextAdminCandidate
                  ? 'Eliminar cocina y salir'
                  : 'Confirmar y quitar cocina'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
