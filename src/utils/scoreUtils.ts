export const getScoreColorClass = (score: number | undefined): string => {
  if (score === undefined || score < 1) return 'border-black/5 dark:border-white/5';
  
  switch (Math.round(score)) {
    case 1: return 'border-red-600 dark:border-red-600/60';
    case 2: return 'border-red-500 dark:border-red-500/60';
    case 3: return 'border-orange-500 dark:border-orange-500/60';
    case 4: return 'border-amber-500 dark:border-amber-500/60';
    case 5: return 'border-yellow-500 dark:border-yellow-500/60';
    case 6: return 'border-lime-500 dark:border-lime-500/60';
    case 7: return 'border-green-500 dark:border-green-500/60';
    case 8: return 'border-emerald-500 dark:border-emerald-500/60';
    case 9: return 'border-teal-500 dark:border-teal-500/60';
    case 10: return 'border-cyan-500 dark:border-cyan-500/60';
    default: return 'border-black/5 dark:border-white/5';
  }
};

export const formatScore = (score: number | undefined): string => {
  if (score === undefined) return '-';
  return Math.round(score).toString();
};
