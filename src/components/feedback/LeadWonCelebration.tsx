import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { PartyPopper } from 'lucide-react';

/** Quanto tempo a comemoração fica na tela. */
const DURATION_MS = 1700;

const SPARK_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#a855f7', '#facc15'];

/** Três estouros em posições e tempos diferentes: um só parece um clique. */
const BURSTS = [
  { left: '28%', top: '34%', delay: 0, sparks: 14 },
  { left: '68%', top: '26%', delay: 220, sparks: 12 },
  { left: '48%', top: '48%', delay: 420, sparks: 16 },
];

/**
 * A preferência do sistema por menos movimento.
 *
 * Partícula voando pela tela é o caso clássico de animação que incomoda quem
 * tem sensibilidade vestibular. Aqui a preferência não reduz a animação: ela
 * a elimina, e sobra só o rótulo — que é a informação de verdade.
 */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    if (!media) return;

    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    media.addEventListener('change', onChange);

    return () => media.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Fogos quando um lead cai numa etapa de ganho.
 *
 * **Só o ganho comemora.** Houve uma versão com lágrimas na etapa de perda e
 * ela foi removida: perder negócio já é ruim sem o software comentar. O
 * registro da perda continua acontecendo — ele só não vira animação.
 *
 * **É sobreposição decorativa, nunca bloqueio.** `pointer-events-none` em
 * tudo e remoção automática depois de {@link DURATION_MS}: quem arrastou o
 * card já quer arrastar o próximo, e uma animação que precisa ser fechada
 * vira obstáculo na terceira vez que aparece.
 *
 * O `role="status"` carrega o desfecho em texto. Quem usa leitor de tela, ou
 * desligou animação, recebe a mesma informação que a tela dá em partículas.
 */
export function LeadWonCelebration({
  leadName,
  onDone,
}: {
  leadName?: string;
  onDone: () => void;
}) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(onDone, DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [onDone]);

  /*
    Ângulos e distâncias sorteados uma vez por montagem. Dentro do render eles
    mudariam a cada re-render do pai e as faíscas saltariam de lugar no meio
    do voo.
  */
  const bursts = useMemo(
    () =>
      BURSTS.map((burst) => ({
        ...burst,
        particles: Array.from({ length: burst.sparks }, (_, index) => {
          const angle = (index / burst.sparks) * Math.PI * 2 + Math.random() * 0.4;
          const distance = 70 + Math.random() * 80;

          return {
            id: index,
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance,
            color: SPARK_COLORS[index % SPARK_COLORS.length],
            duration: 900 + Math.random() * 500,
          };
        }),
      })),
    [],
  );

  return createPortal(
    <div aria-live="polite" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {!reducedMotion &&
        bursts.map((burst, burstIndex) => (
          <div key={burstIndex} className="absolute" style={{ left: burst.left, top: burst.top }}>
            <span
              className="lead-burst absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/40 blur-xl"
              style={{ '--spark-delay': `${burst.delay}ms` } as React.CSSProperties}
            />
            {burst.particles.map((particle) => (
              <span
                key={particle.id}
                className="lead-spark absolute h-2 w-2 rounded-full"
                style={
                  {
                    backgroundColor: particle.color,
                    boxShadow: `0 0 8px ${particle.color}`,
                    '--spark-x': `${particle.x}px`,
                    '--spark-y': `${particle.y}px`,
                    '--spark-delay': `${burst.delay}ms`,
                    '--spark-duration': `${particle.duration}ms`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        ))}

      <div className="absolute inset-x-0 top-[30%] flex justify-center px-4">
        <div
          role="status"
          className="lead-outcome-label flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-pop)] ring-1 ring-emerald-700/20"
        >
          <PartyPopper className="h-4 w-4" aria-hidden="true" />
          Negócio ganho!
          {leadName && <span className="font-normal opacity-80">· {leadName}</span>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
