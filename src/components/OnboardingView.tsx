import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Copy, KeyRound, Plus, Users } from 'lucide-react';
import type { KitchenState, SessionInfo } from '../types/fresko';

interface OnboardingViewProps {
  onComplete: (session: SessionInfo, kitchen: KitchenState) => void;
}

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [mode, setMode] = useState<'choice' | 'join'>('choice');
  const [codigoCocina, setCodigoCocina] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Step after creating a kitchen (User Story 1: show 10-char code + "Continuar" button)
  const [createdData, setCreatedData] = useState<{
    session: SessionInfo;
    kitchen: KitchenState;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  function validateNombre(): string | null {
    if (!nombreUsuario) {
      return 'Introduce tu nombre de usuario para continuar.';
    }
    if (nombreUsuario !== nombreUsuario.trim()) {
      return 'El nombre de usuario no puede tener espacios vacíos al inicio o al final.';
    }
    if (nombreUsuario.length < 2 || nombreUsuario.length > 30) {
      return 'El nombre de usuario debe tener entre 2 y 30 caracteres.';
    }
    return null;
  }

  async function handleCreateKitchen() {
    setErrorMsg('');
    const nameError = validateNombre();
    if (nameError) {
      setErrorMsg(nameError);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/kitchens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombreUsuario }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo crear la cocina digital.');
        return;
      }
      setCreatedData({ session: data.session, kitchen: data.kitchen });
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinKitchen(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const nameError = validateNombre();
    if (nameError) {
      setErrorMsg(nameError);
      return;
    }

    const cleanCode = codigoCocina.trim().toUpperCase();
    if (!/^[A-Z0-9]{10}$/.test(cleanCode)) {
      setErrorMsg(
        'Código no válido. Introduce un código de cocina de 10 caracteres alfanuméricos existente.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/kitchens/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombreUsuario, codigoCocina: cleanCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            'Código no válido. Introduce un código de cocina de 10 caracteres alfanuméricos existente.'
        );
        return;
      }
      onComplete(data.session, data.kitchen);
    } catch {
      setErrorMsg('Error de comunicación. Comprueba tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyCode() {
    if (!createdData) return;
    try {
      await navigator.clipboard.writeText(createdData.kitchen.codigoCocina);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-[#111815] flex flex-col justify-between">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-8">
        <span className="font-display text-2xl font-bold tracking-tight text-[#111815] whitespace-nowrap shrink-0">
          Fresko
        </span>
        <span className="text-sm text-[#526058] whitespace-nowrap shrink-0">
          Cocina digital compartida
        </span>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left column: Value proposition + clean architectural SVG */}
        <section className="lg:col-span-6 space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#15803D]">
              Nevera · Congelador · Despensa
            </p>
            <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-[#111815] leading-[1.1] [text-wrap:balance]">
              Organiza lo que hay en casa antes de que caduque.
            </h1>
            <p className="text-base text-[#526058] leading-relaxed max-w-xl">
              Registra tus alimentos con su ubicación y fecha de caducidad (y fotografía opcional),
              recibe avisos a tiempo, descubre recetas con lo que ya tienes y comparte la lista de la
              compra con toda tu familia desde un único código de cocina.
            </p>
          </div>

          <div className="border-t border-[#E4EAE6] pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <h2 className="text-sm font-semibold text-[#111815]">Alertas a tiempo</h2>
              <p className="mt-1 text-sm text-[#526058]">
                Control visual de caducidad en nevera, congelador y despensa.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#111815]">Recetas en minutos</h2>
              <p className="mt-1 text-sm text-[#526058]">
                Aprovecha los ingredientes disponibles en 15, 30 o 45 minutos.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#111815]">Compra automática</h2>
              <p className="mt-1 text-sm text-[#526058]">
                Al consumir un producto pasa directo a la lista familiar.
              </p>
            </div>
          </div>

          {/* Clean architectural pantry SVG illustration */}
          <div className="hidden sm:block pt-2">
            <svg
              viewBox="0 0 560 150"
              className="w-full max-w-lg h-auto text-[#15803D]"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="558"
                height="148"
                rx="14"
                fill="#FFFFFF"
                stroke="#E4EAE6"
                strokeWidth="1.5"
              />
              <line x1="186" y1="16" x2="186" y2="134" stroke="#E4EAE6" strokeWidth="1.5" />
              <line x1="372" y1="16" x2="372" y2="134" stroke="#E4EAE6" strokeWidth="1.5" />

              {/* Zone 1: Nevera */}
              <rect x="28" y="28" width="44" height="58" rx="8" fill="#F0FDF4" stroke="#15803D" strokeWidth="1.5" />
              <line x1="28" y1="52" x2="72" y2="52" stroke="#15803D" strokeWidth="1.5" />
              <line x1="62" y1="36" x2="62" y2="45" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
              <line x1="62" y1="60" x2="62" y2="74" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
              <text x="28" y="112" fill="#111815" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                Nevera
              </text>
              <text x="28" y="128" fill="#526058" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Frescos y lácteos
              </text>

              {/* Zone 2: Congelador */}
              <rect x="214" y="28" width="44" height="58" rx="8" fill="#F0F9FF" stroke="#0369A1" strokeWidth="1.5" />
              <path d="M236 42V72M223 50L249 64M249 50L223 64" stroke="#0369A1" strokeWidth="1.5" strokeLinecap="round" />
              <text x="214" y="112" fill="#111815" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                Congelador
              </text>
              <text x="214" y="128" fill="#526058" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Larga conservación
              </text>

              {/* Zone 3: Despensa */}
              <rect x="400" y="28" width="44" height="58" rx="8" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.5" />
              <line x1="408" y1="48" x2="436" y2="48" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="408" y1="66" x2="436" y2="66" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
              <text x="400" y="112" fill="#111815" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
                Despensa
              </text>
              <text x="400" y="128" fill="#526058" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Secos y conservas
              </text>
            </svg>
          </div>
        </section>

        {/* Right column: Registration or Code Confirmation */}
        <section className="lg:col-span-6">
          <div className="bg-white border border-[#E4EAE6] rounded-2xl p-6 sm:p-8 shadow-sm">
            {createdData ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#15803D]">Cocina digital lista</p>
                  <h2 className="font-display text-2xl font-bold text-[#111815]">
                    Tu código exclusivo de cocina
                  </h2>
                  <p className="text-sm text-[#526058]">
                    Comparte este código de 10 caracteres con los miembros de tu familia para que
                    puedan acceder desde otros dispositivos. También podrás consultarlo más adelante
                    en la sección Familia.
                  </p>
                </div>

                <div className="bg-[#F8FAF9] border border-[#E4EAE6] rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-[#526058] block mb-1">Código de cocina</span>
                    <span className="font-mono text-2xl font-semibold tracking-[0.18em] text-[#111815] tabular-nums select-all">
                      {createdData.kitchen.codigoCocina}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4DDD7] bg-white text-sm font-medium text-[#111815] hover:bg-[#F3F6F4] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copiado' : 'Copiar código'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onComplete(createdData.session, createdData.kitchen)}
                  className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  Continuar
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-bold text-[#111815]">
                    Accede a tu cocina
                  </h2>
                  <p className="text-sm text-[#526058]">
                    Elige un nombre de usuario para empezar. Solo puede haber una cocina activa por
                    dispositivo.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="nombreUsuario"
                    className="block text-sm font-medium text-[#111815] mb-1.5"
                  >
                    Nombre de usuario
                  </label>
                  <input
                    id="nombreUsuario"
                    type="text"
                    maxLength={30}
                    value={nombreUsuario}
                    onChange={(e) => {
                      setNombreUsuario(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Ej. Elena, Carlos, Mamá..."
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DDD7] bg-white text-[#111815] placeholder:text-[#8A968F] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D] transition-colors"
                  />
                  <p className="mt-1.5 text-xs text-[#526058]">
                    Entre 2 y 30 caracteres sin espacios al inicio o al final.
                  </p>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
                  >
                    {errorMsg}
                  </div>
                )}

                {mode === 'choice' ? (
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleCreateKitchen}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {loading ? 'Creando cocina...' : 'Crea tu propia cocina digital'}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setErrorMsg('');
                        setMode('join');
                      }}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-[#111815] font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Users className="w-4 h-4" />
                      Agregar una cocina
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleJoinKitchen} className="space-y-4 pt-1">
                    <div>
                      <label
                        htmlFor="codigoCocina"
                        className="block text-sm font-medium text-[#111815] mb-1.5"
                      >
                        Código de cocina (10 caracteres alfanuméricos)
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-[#526058] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="codigoCocina"
                          type="text"
                          maxLength={10}
                          value={codigoCocina}
                          onChange={(e) => {
                            setCodigoCocina(e.target.value.toUpperCase());
                            if (errorMsg) setErrorMsg('');
                          }}
                          placeholder="Ej. A7B9K2M4P1"
                          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-[#D4DDD7] bg-white font-mono uppercase tracking-widest text-[#111815] placeholder:text-[#8A968F] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:border-[#15803D]"
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-[#526058]">
                        Código de demostración precargado:{' '}
                        <span className="font-mono font-semibold text-[#111815] select-all">
                          V49850543K
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setMode('choice');
                          setErrorMsg('');
                        }}
                        className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] text-sm font-medium text-[#111815] transition-colors cursor-pointer"
                      >
                        Volver
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {loading ? 'Comprobando código...' : 'Unirse a la cocina'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-5 border-t border-[#E4EAE6] flex flex-wrap items-center justify-between gap-4 text-xs text-[#526058]">
        <span>Fresko · Gestión doméstica colaborativa</span>
        <span>Nevera, congelador y despensa sincronizados en tiempo real</span>
      </footer>
    </div>
  );
}
