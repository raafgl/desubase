import { useMotionValue, useAnimationFrame } from 'motion/react';
import { RefObject } from 'react';

export function useDynamicScrollProgress(ref: RefObject<HTMLElement | null>) {
  const progress = useMotionValue(0);

  useAnimationFrame(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    
    // offset: ["start 90%", "end 10%"]
    const startY = windowHeight * 0.9;
    const distance = (windowHeight * 0.8) + rect.height;
    
    let currentProgress = (startY - rect.top) / distance;
    currentProgress = Math.max(0, Math.min(1, currentProgress));
    
    progress.set(currentProgress);
  });

  return progress;
}
