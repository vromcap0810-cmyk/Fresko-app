import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, ChefHat, Clock, Loader2, Sparkles } from 'lucide-react';
import type { FreskoAIResponse, KitchenState } from '../types/fresko';
import { formatStorageLocation, getFreshnessMeta } from '../utils/freshness';

interface RecipesViewProps {
  token: string;
  kitchen: KitchenState;
  onKitchenUpdate: (kitchen: KitchenState) => void;
  onToast: (message: string, variant?: 'info' | 'warning' | 'success') => void;
}

const FAST_INGREDIENT_LIMIT = 5;
const MAX_INGREDIENT_LIMIT = 10;

export function RecipesView({
  token,
  kitchen,
  onKitchenUpdate,
  onToast,
}: RecipesViewProps) {
  const [tiempoMaximo, setTiempoMaximo] = useState<15 | 30 | 45>(15);
  const [selectedFoodIds, setSelectedFoodIds] = useState<string[]>(() => {
    const seen = new Set<string>();
    const initial: string[] = [];
    for (const item of kitchen.alimentos) {
      const key = item.nombreAlimento.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        initial.push(item.id);
      }
      if (initial.length >= FAST_INGREDIENT_LIMIT) break;
    }
    return initial;
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [aiResponse, setAiResponse] = useState<FreskoAIResponse | null>(null);

  // Keep selected IDs valid whenever stored inventory changes
  useEffect(() => {
    const validIds = new Set(kitchen.alimentos.map((a) => a.id));
    setSelectedFoodIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [kitchen.alimentos]);

  const sortedFoods = useMemo(
    () =>
      [...kitchen.alimentos].sort((a, b) => a.fechaCaducidad.localeCompare(b.fechaCaducidad)),
    [kitchen.alimentos]
  );

  const selectedNames = useMemo(() => {
    const selectedSet = new Set(selectedFoodIds);
    const names: string[] = [];
    const seen = new Set<string>();
    for (const item of sortedFoods) {
      if (selectedSet.has(item.id)) {
        const key = item.nombreAlimento.trim().toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          names.push(item.nombreAlimento.trim());
        }
      }
    }
    return names;
  }, [sortedFoods, selectedFoodIds]);

  const cannotGenerate =
    kitchen.alimentos.length === 0 ||
    selectedNames.length === 0 ||
    selectedNames.length > MAX_INGREDIENT_LIMIT;
  const isExtendedSelection = selectedNames.length > FAST_INGREDIENT_LIMIT;

  function toggleFood(id: string) {
    setErrorMsg('');
    setSelectedFoodIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      const target = sortedFoods.find((f) => f.id === id);
      if (!target) return prev;
      const targetKey = target.nombreAlimento.trim().toLowerCase();
      const alreadyHasName = selectedNames.some((n) => n.toLowerCase() === targetKey);
      if (!alreadyHasName && selectedNames.length >= MAX_INGREDIENT_LIMIT) {
        setErrorMsg(
          `Solo puedes combinar un máximo de ${MAX_INGREDIENT_LIMIT} ingredientes por receta (hasta ${FAST_INGREDIENT_LIMIT} para el límite de 1 minuto).`
        );
        return prev;
      }
      return [...prev, id];
    });
  }

  function selectUpTo(limit: number) {
    setErrorMsg('');
    const seen = new Set<string>();
    const nextIds: string[] = [];
    for (const item of sortedFoods) {
      const key = item.nombreAlimento.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        nextIds.push(item.id);
      }
      if (nextIds.length >= limit) break;
    }
    setSelectedFoodIds(nextIds);
  }

  function clearAll() {
    setErrorMsg('');
    setSelectedFoodIds([]);
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (kitchen.alimentos.length === 0 || selectedNames.length === 0) {
      setErrorMsg('Selecciona al menos un alimento disponible de tu cocina.');
      return;
    }

    if (selectedNames.length > MAX_INGREDIENT_LIMIT) {
      setErrorMsg(`Puedes seleccionar un máximo de ${MAX_INGREDIENT_LIMIT} ingredientes por receta.`);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const clientTimeoutMs = selectedNames.length <= FAST_INGREDIENT_LIMIT ? 62000 : 92000;
    const timeoutId = window.setTimeout(() => controller.abort(), clientTimeoutMs);
    try {
      const res = await fetch('/api/ai/recipe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          tiempoMaximo,
          ingredientesSeleccionados: selectedNames,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            'Error de comunicación al generar la receta. Comprueba tu conexión e inténtalo de nuevo.'
        );
        return;
      }

      if (data.kitchen) onKitchenUpdate(data.kitchen);
      setAiResponse(data.aiResult);

      if (data.aiResult?.esEntradaValida === false) {
        setErrorMsg(
          data.aiResult.mensajeError ||
            'La petición no es válida según las normas de Fresko.'
        );
      } else if (Array.isArray(data.unlockedAchievements)) {
        for (const ach of data.unlockedAchievements) {
          onToast(`Logro #${ach.numero} desbloqueado: ${ach.nombre} · ${ach.recompensaIman}`, 'info');
        }
      }
    } catch {
      setErrorMsg(
        'Error de comunicación al generar la receta. Comprueba tu conexión e inténtalo de nuevo.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111815]">
          Recetas de aprovechamiento
        </h1>
        <p className="mt-1 text-sm text-[#526058]">
          Combina los ingredientes de tu nevera, congelador o despensa (hasta 5 para respuesta en
          1 minuto, o hasta 10 para elaboraciones más completas).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Configuration Panel: Closed selector of stored items */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white border border-[#E4EAE6] rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#111815]">
              Alimentos disponibles en tu cocina
            </h2>
            <p className="text-xs text-[#526058]">
              Selector cerrado: marca entre 1 y 10 alimentos almacenados para que la receta los
              combine todos.
            </p>
          </div>

          <div>
            <label htmlFor="tiempoMaximo" className="block text-sm font-medium text-[#111815] mb-1.5">
              Tiempo máximo disponible
            </label>
            <select
              id="tiempoMaximo"
              value={tiempoMaximo}
              onChange={(e) => setTiempoMaximo(Number(e.target.value) as 15 | 30 | 45)}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
            >
              <option value={15}>15 minutos</option>
              <option value={30}>30 minutos</option>
              <option value={45}>45 minutos</option>
            </select>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#111815] tabular-nums">
                Ingredientes ({selectedNames.length}/{MAX_INGREDIENT_LIMIT})
              </span>
              {sortedFoods.length > 0 && (
                <div className="flex items-center gap-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => selectUpTo(FAST_INGREDIENT_LIMIT)}
                    className="text-[#15803D] hover:underline cursor-pointer"
                  >
                    Hasta 5
                  </button>
                  <button
                    type="button"
                    onClick={() => selectUpTo(MAX_INGREDIENT_LIMIT)}
                    className="text-[#15803D] hover:underline cursor-pointer"
                  >
                    Hasta 10
                  </button>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="text-[#526058] hover:underline cursor-pointer"
                  >
                    Ninguno
                  </button>
                </div>
              )}
            </div>

            {sortedFoods.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F8FAF9] border border-[#E4EAE6] text-xs text-[#526058]">
                No hay alimentos almacenados en tu nevera, congelador ni despensa. Añade productos
                primero para pedir una receta.
              </div>
            ) : (
              <div
                role="group"
                aria-label="Seleccionar alimentos almacenados"
                className="max-h-64 overflow-y-auto space-y-2 pr-1"
              >
                {sortedFoods.map((food) => {
                  const checked = selectedFoodIds.includes(food.id);
                  const atMaxCap =
                    !checked && selectedNames.length >= MAX_INGREDIENT_LIMIT;
                  const freshness = getFreshnessMeta(food.fechaCaducidad, food.estadoConsumo);
                  return (
                    <button
                      key={food.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      disabled={atMaxCap}
                      onClick={() => toggleFood(food.id)}
                      className={`w-full min-h-[46px] px-3.5 py-2 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                        checked
                          ? 'bg-[#F0FDF4] border-[#15803D] cursor-pointer'
                          : atMaxCap
                            ? 'bg-[#F8FAF9] border-[#E4EAE6] opacity-50 cursor-not-allowed'
                            : 'bg-[#F8FAF9] border-[#E4EAE6] hover:border-[#C5D0C9] cursor-pointer'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111815] truncate">
                          {food.nombreAlimento}
                        </p>
                        <p className="text-[11px] text-[#526058] flex flex-wrap items-center gap-x-1.5">
                          <span>{formatStorageLocation(food.ubicacionAlmacen)}</span>
                          <span aria-hidden="true">·</span>
                          <span className={freshness.textColorClass}>{freshness.detailText}</span>
                        </p>
                      </div>

                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#15803D] border-[#15803D] text-white'
                            : 'bg-white border-[#CBD5CF]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-xs text-[#526058]">
              Hasta 5 ingredientes: límite de espera de 1 minuto. Hasta 10 ingredientes: permitido
              con posible tiempo extra. Solo usa tus ingredientes y básicos (agua, sal, aceite y
              pimienta).
            </p>
          </div>

          {isExtendedSelection && (
            <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-start gap-2.5 text-xs font-medium text-[#92400E]">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <span>
                Has seleccionado {selectedNames.length} ingredientes (más de 5): al combinar tantos
                alimentos en una receta elaborada, es posible que tarde más tiempo en generarse.
              </span>
            </div>
          )}

          {selectedNames.length === 0 && (
            <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-medium text-[#92400E]">
              Selecciona al menos un alimento disponible de tu cocina.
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

          <button
            type="submit"
            disabled={loading || cannotGenerate}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loading
              ? isExtendedSelection
                ? 'Elaborando receta completa (puede tardar más)...'
                : 'Elaborando receta (máx. 1 min)...'
              : 'Sugerir receta'}
          </button>
        </form>

        {/* Result Panel */}
        <section className="lg:col-span-7">
          {aiResponse && aiResponse.esEntradaValida ? (
            <article className="bg-white border border-[#E4EAE6] rounded-2xl p-6 sm:p-8 space-y-6">
              {aiResponse.alertaCaducidad?.hayAlerta && (
                <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-start gap-3 text-sm text-[#92400E]">
                  <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Aviso de caducidad y revisión</p>
                    <p>{aiResponse.alertaCaducidad.mensajeNotificacion}</p>
                    {aiResponse.alertaCaducidad.alimentosAbiertosPorRevisar?.length > 0 && (
                      <p className="text-xs">
                        Abiertos por revisar:{' '}
                        {aiResponse.alertaCaducidad.alimentosAbiertosPorRevisar.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-2 border-b border-[#E4EAE6] pb-5">
                <h2 className="font-display text-2xl font-bold text-[#111815]">
                  {aiResponse.recetaSugerida.tituloReceta}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#526058]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-4 h-4 text-[#15803D]" />
                    {aiResponse.recetaSugerida.tiempoMinutos} min
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Dificultad: {aiResponse.recetaSugerida.dificultad}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {aiResponse.recetaSugerida.pasos.length} pasos
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#111815]">Ingredientes utilizados</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#36413B]">
                  {aiResponse.recetaSugerida.ingredientesUsados.map((ing, idx) => (
                    <li
                      key={`${ing}-${idx}`}
                      className="py-2 px-3 rounded-lg bg-[#F8FAF9] border border-[#E4EAE6]"
                    >
                      {ing}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#111815]">Preparación paso a paso</h3>
                <ol className="space-y-3">
                  {aiResponse.recetaSugerida.pasos.map((paso, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-[#111815]">
                      <span className="w-6 h-6 rounded-lg bg-[#F0FDF4] text-[#15803D] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{paso}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          ) : (
            <div className="bg-white border border-[#E4EAE6] rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center mx-auto">
                <ChefHat className="w-6 h-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#111815]">
                Tu receta aparecerá aquí
              </h2>
              <p className="text-sm text-[#526058] max-w-md mx-auto">
                Marca hasta 5 ingredientes (o hasta 10 para elaboraciones más complejas), elige el
                tiempo disponible y pulsa «Sugerir receta».
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
