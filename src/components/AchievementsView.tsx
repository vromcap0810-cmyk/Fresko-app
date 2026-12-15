import { useMemo, useState } from 'react';
import { CheckCircle2, Crown, Lock } from 'lucide-react';
import type { KitchenState } from '../types/fresko';
import { MagnetBadgeIcon } from './MagnetBadgeIcon';

interface AchievementsViewProps {
  kitchen: KitchenState;
}

export function AchievementsView({ kitchen }: AchievementsViewProps) {
  const [filter, setFilter] = useState<'todos' | 'desbloqueados' | 'pendientes'>('todos');

  const individual = useMemo(
    () => kitchen.logros.filter((l) => !l.esMaestroDorado),
    [kitchen.logros]
  );
  const master = useMemo(
    () => kitchen.logros.find((l) => l.esMaestroDorado),
    [kitchen.logros]
  );

  const unlockedCount = individual.filter((l) => l.desbloqueado).length;

  const filtered = useMemo(() => {
    if (filter === 'desbloqueados') return individual.filter((l) => l.desbloqueado);
    if (filter === 'pendientes') return individual.filter((l) => !l.desbloqueado);
    return individual;
  }, [individual, filter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111815]">
            Logros e imanes (50 + 1)
          </h1>
          <p className="mt-1 text-sm text-[#526058]">
            Cada logro desbloqueado otorga un título visible en tu familia y un imán decorativo para
            las puertas del congelador y de la nevera.
          </p>
        </div>

        <div className="bg-white border border-[#E4EAE6] rounded-xl px-4 py-2.5 text-sm font-semibold text-[#111815] tabular-nums whitespace-nowrap shrink-0">
          {unlockedCount} / 50 + {master?.desbloqueado ? '1' : '0'} maestro
        </div>
      </div>

      {/* Master Golden Achievement (#51) */}
      {master && (
        <section
          className={`border-2 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            master.desbloqueado
              ? 'bg-gradient-to-r from-[#FEF3C7] via-[#FDE68A]/70 to-[#FEF9C3] border-[#D97706]'
              : 'bg-white border-[#E4EAE6]'
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                master.desbloqueado
                  ? 'bg-[#D97706] text-white'
                  : 'bg-[#EDF2EE] text-[#6B7A72]'
              }`}
            >
              <Crown className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#B45309]">
                Logro Maestro #51 · {master.desbloqueado ? 'Desbloqueado' : 'Pendiente (50/50)'}
              </p>
              <h2 className="font-display text-xl font-bold text-[#111815]">{master.nombre}</h2>
              <p className="text-sm text-[#526058]">{master.descripcion}</p>
              <p className="text-xs font-medium text-[#111815] pt-0.5">
                Recompensa: {master.recompensaIman} · Título familiar: {master.descripcionInsigniaFamilia}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="font-mono text-2xl font-bold text-[#111815] tabular-nums">
              {unlockedCount}/50
            </span>
          </div>
        </section>
      )}

      {/* Filter tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-xl">
        {(
          [
            { id: 'todos', label: `Todos (${individual.length})` },
            { id: 'desbloqueados', label: `Desbloqueados (${unlockedCount})` },
            { id: 'pendientes', label: `Pendientes (${individual.length - unlockedCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-[#111815] shadow-xs'
                : 'text-[#526058] hover:text-[#111815]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 50 Individual Achievements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((logro) => (
          <article
            key={logro.id}
            className={`border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
              logro.desbloqueado
                ? 'bg-white border-[#BBF7D0]'
                : 'bg-[#F8FAF9] border-[#E4EAE6] opacity-90'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-full border border-[#D4DDD7] bg-white flex items-center justify-center shrink-0"
                    style={{ color: logro.desbloqueado ? logro.colorIman : '#9CA3AF' }}
                  >
                    {logro.desbloqueado ? (
                      <MagnetBadgeIcon iconKey={logro.iconoIman} className="w-5 h-5" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#526058] tabular-nums">
                    #{String(logro.numero).padStart(2, '0')}
                  </span>
                </div>

                <span
                  className={`text-xs font-semibold inline-flex items-center gap-1 ${
                    logro.desbloqueado ? 'text-[#16A34A]' : 'text-[#526058]'
                  }`}
                >
                  {logro.desbloqueado && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {logro.desbloqueado ? 'Desbloqueado' : 'Bloqueado'}
                </span>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#111815]">{logro.nombre}</h3>
                <p className="mt-1 text-xs text-[#526058] leading-relaxed">{logro.descripcion}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4EAE6] text-xs space-y-1">
              <p className="font-medium text-[#111815]">{logro.recompensaIman}</p>
              <p className="text-[#526058]">
                Título familiar: {logro.descripcionInsigniaFamilia}
              </p>
              {logro.desbloqueado && logro.desbloqueadoPor && (
                <p className="text-[#15803D] font-medium">
                  Conseguido por {logro.desbloqueadoPor}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
