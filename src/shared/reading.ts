export interface ReadingProgressParams {
  scrollY: number;
  containerTop?: number;
  containerHeight?: number;
  viewportHeight: number;
  docScrollHeight: number;
}

export function calculateReadingProgress({
  scrollY,
  containerTop,
  containerHeight,
  viewportHeight,
  docScrollHeight,
}: ReadingProgressParams): number {
  if (scrollY <= 0) return 0;

  let maxScroll: number;
  if (
    typeof containerTop === 'number' &&
    typeof containerHeight === 'number' &&
    containerHeight > 0
  ) {
    maxScroll = Math.max(1, containerTop + containerHeight - viewportHeight);
  } else {
    maxScroll = Math.max(1, docScrollHeight - viewportHeight);
  }

  return Math.min(1, Math.max(0, scrollY / maxScroll));
}

export function calculateRemainingReadingMinutes(
  totalMinutes: number,
  progress: number
): number {
  const safeTotal = Math.max(1, Math.round(totalMinutes));
  const clamped = Math.min(1, Math.max(0, progress));
  if (clamped >= 0.98) return 0;
  if (clamped <= 0) return safeTotal;
  return Math.max(1, Math.ceil(safeTotal * (1 - clamped)));
}

export function formatReadingRemainingLabel(
  totalMinutes: number,
  progress: number
): string {
  const remaining = calculateRemainingReadingMinutes(totalMinutes, progress);
  if (remaining === 0) return 'Lecture terminée';
  if (remaining === 1) return '1 min restante';
  return `${remaining} min restantes`;
}
