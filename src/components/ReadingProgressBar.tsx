import { Clock } from 'lucide-react';
import { type RefObject, useEffect, useState } from 'react';
import {
  calculateReadingProgress,
  formatReadingRemainingLabel,
} from '../shared/reading';

interface ReadingProgressBarProps {
  targetRef?: RefObject<HTMLElement | null>;
  totalMinutes?: number;
}

export function ReadingProgressBar({
  targetRef,
  totalMinutes,
}: ReadingProgressBarProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const compute = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollY = window.scrollY || doc.scrollTop || 0;
      const targetEl = targetRef?.current;

      let containerTop: number | undefined;
      let containerHeight: number | undefined;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        containerTop = rect.top + scrollY;
        containerHeight = rect.height;
      }

      const ratio = calculateReadingProgress({
        scrollY,
        containerTop,
        containerHeight,
        viewportHeight: window.innerHeight,
        docScrollHeight: doc.scrollHeight,
      });
      setProgress(ratio);
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [targetRef]);

  const percent = Math.round(progress * 100);
  const completed = percent >= 98;
  const remainingLabel =
    typeof totalMinutes === 'number'
      ? formatReadingRemainingLabel(totalMinutes, progress)
      : null;

  return (
    <div className="fixed top-[55px] sm:top-[67px] lg:top-[71px] left-0 right-0 z-40 pointer-events-none">
      {/* Horizontal 3px Progress Track */}
      <div
        role="progressbar"
        aria-label="Progression de lecture"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-[3px] w-full bg-slate-200/80"
      >
        <div
          className={`h-full w-full origin-left transition-transform duration-75 ${
            completed ? 'bg-[#04762D]' : 'bg-[#074FA9]'
          }`}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Subtle Editorial Reading-Time & Progress Readout (tablet/desktop only to keep mobile content unobstructed) */}
      {remainingLabel && percent >= 2 && (
        <div className="mx-auto hidden sm:flex max-w-7xl justify-end px-4 sm:px-6 lg:px-8">
          <div
            data-testid="reading-time-indicator"
            className="inline-flex items-center gap-2 border border-t-0 border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#090C14] backdrop-blur-sm shadow-2xs tabular-nums"
          >
            <Clock
              className={`h-3 w-3 shrink-0 ${
                completed ? 'text-[#04762D]' : 'text-[#074FA9]'
              }`}
              aria-hidden="true"
            />
            <span>{remainingLabel}</span>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <span className={completed ? 'text-[#04762D]' : 'text-[#074FA9]'}>
              {percent} %
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
