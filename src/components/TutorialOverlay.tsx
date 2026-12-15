import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

interface TutorialStep {
  selector: string;
  title: string;
  description: string;
}

const STEPS: TutorialStep[] = [
  {
    selector: '[data-tutorial="fridge-door"]',
    title: 'Nevera y congelador limpios',
    description:
      'Toca la nevera para elegir primero entre «Puerta abierta» o «Interior» antes de ver sus baldas, o toca el congelador para abrir su interior directamente.',
  },
  {
    selector: '[data-tutorial="nav-despensa"]',
    title: 'Despensa independiente',
    description:
      'Pulsa el botón «Despensa» para ver tus productos directamente sobre sus baldas y haz clic sobre ella cuando quieras gestionar baldas o alimentos.',
  },
  {
    selector: '[data-tutorial="personalizar-btn"]',
    title: 'Personaliza baldas e imanes',
    description:
      'Desde «Personalizar» puedes elegir el número de baldas (hasta 10 en nevera/congelador y 15 en despensa), situar el congelador arriba o abajo y colocar imanes de logros en ambas puertas.',
  },
  {
    selector: '[data-tutorial="add-food-btn"]',
    title: 'Registro instantáneo',
    description:
      'Pulsa «Añadir alimento» para guardar al instante un producto con su ubicación, número de balda, fecha de caducidad futura y fotografía opcional.',
  },
  {
    selector: '[data-tutorial="nav-recetas"]',
    title: 'Recetas con tu inventario',
    description:
      'Marca únicamente los alimentos disponibles en tu nevera, congelador o despensa para recibir una receta en 15, 30 o 45 minutos.',
  },
  {
    selector: '[data-tutorial="nav-compra"]',
    title: 'Lista de la compra automática',
    description:
      'Cuando consumas un alimento, pasará automáticamente aquí para que toda tu familia sepa qué falta por comprar.',
  },
  {
    selector: '[data-tutorial="nav-logros"]',
    title: '50 logros + Logro Maestro Dorado',
    description:
      'Desbloquea 50 insignias familiares e imanes para las puertas del congelador y de la nevera. Al completar los 50, ambos se volverán dorados.',
  },
  {
    selector: '[data-tutorial="nav-familia"]',
    title: 'Familia y código persistente',
    description:
      'Tu sesión queda guardada en el dispositivo y tu código de 10 caracteres se conserva entre versiones. Aquí puedes copiarlo o salir con «Quitar cocina».',
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TutorialOverlayProps {
  onFinish: () => void;
}

export function TutorialOverlay({ onFinish }: TutorialOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  const step = STEPS[stepIndex];

  const measureTarget = useCallback(() => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(step.selector));
    const visible = candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    if (!visible) {
      setTargetRect(null);
      return;
    }

    const rect = visible.getBoundingClientRect();
    const pad = 6;
    setTargetRect({
      top: Math.max(0, rect.top - pad),
      left: Math.max(0, rect.left - pad),
      width: rect.width + pad * 2,
      height: rect.height + pad * 2,
    });
  }, [step.selector]);

  useEffect(() => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(step.selector));
    const visible = candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (visible) {
      visible.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    const timer = window.setTimeout(measureTarget, 80);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [step.selector, measureTarget]);

  const isLast = stepIndex === STEPS.length - 1;

  // Position dialog cleanly near the highlighted target without overflowing viewport
  let cardStyle: { top?: string; bottom?: string; left: string; transform: string } = {
    bottom: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
  };

  if (targetRect) {
    const vh = window.innerHeight;
    const spaceBelow = vh - (targetRect.top + targetRect.height);
    if (spaceBelow > 230) {
      cardStyle = {
        top: `${Math.min(vh - 220, targetRect.top + targetRect.height + 16)}px`,
        left: '50%',
        transform: 'translateX(-50%)',
      };
    } else if (targetRect.top > 230) {
      cardStyle = {
        bottom: `${vh - targetRect.top + 16}px`,
        left: '50%',
        transform: 'translateX(-50%)',
      };
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
    >
      {/* 4-segment dark backdrop creating an illuminated cutout around targetRect */}
      {targetRect ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 bg-black/65 pointer-events-auto"
            style={{ height: `${targetRect.top}px` }}
          />
          <div
            className="fixed left-0 right-0 bottom-0 bg-black/65 pointer-events-auto"
            style={{ top: `${targetRect.top + targetRect.height}px` }}
          />
          <div
            className="fixed left-0 bg-black/65 pointer-events-auto"
            style={{
              top: `${targetRect.top}px`,
              height: `${targetRect.height}px`,
              width: `${targetRect.left}px`,
            }}
          />
          <div
            className="fixed right-0 bg-black/65 pointer-events-auto"
            style={{
              top: `${targetRect.top}px`,
              height: `${targetRect.height}px`,
              left: `${targetRect.left + targetRect.width}px`,
            }}
          />
          {/* Illuminated ring around focused element */}
          <div
            className="fixed rounded-2xl ring-3 ring-[#22C55E] shadow-[0_0_0_2px_rgba(255,255,255,0.85)] pointer-events-none transition-all duration-150"
            style={{
              top: `${targetRect.top}px`,
              left: `${targetRect.left}px`,
              width: `${targetRect.width}px`,
              height: `${targetRect.height}px`,
            }}
          />
        </>
      ) : (
        <div className="fixed inset-0 bg-black/65" />
      )}

      {/* Top-right "Saltar tutorial" button */}
      <button
        type="button"
        onClick={onFinish}
        className="fixed top-4 right-4 z-[80] min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#F3F6F4] text-[#111815] text-sm font-semibold shadow-lg border border-[#E4EAE6] inline-flex items-center gap-2 cursor-pointer"
      >
        Saltar tutorial
        <X className="w-4 h-4" />
      </button>

      {/* Dialog card */}
      <div
        className="fixed z-[80] w-[calc(100%-2rem)] max-w-md bg-white border border-[#E4EAE6] rounded-2xl p-6 shadow-2xl space-y-4"
        style={cardStyle}
      >
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#15803D] tabular-nums">
            Paso {stepIndex + 1} de {STEPS.length}
          </p>
          <h2 id="tutorial-title" className="font-display text-xl font-bold text-[#111815]">
            {step.title}
          </h2>
          <p className="text-sm text-[#526058] leading-relaxed">{step.description}</p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E4EAE6]">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4DDD7] bg-white hover:bg-[#F3F6F4] disabled:opacity-40 text-xs font-semibold text-[#111815] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Anterior
          </button>

          <button
            type="button"
            onClick={() => {
              if (isLast) onFinish();
              else setStepIndex((i) => i + 1);
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isLast ? 'Empezar' : 'Siguiente'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
