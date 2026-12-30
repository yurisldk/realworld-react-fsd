import { useEffect, useState } from 'react';

interface UseFakeProgressOptions {
  isAnimating: boolean;
  animationDuration?: number;
  incrementDuration?: number;
  minimum?: number;
}

interface UseFakeProgressReturn {
  progress: number;
  isFinished: boolean;
  animationDuration: number;
}

function getIncrement(currentProgress: number): number {
  if (currentProgress >= 0 && currentProgress < 0.2) return 0.1;
  if (currentProgress >= 0.2 && currentProgress < 0.5) return 0.04;
  if (currentProgress >= 0.5 && currentProgress < 0.8) return 0.02;
  if (currentProgress >= 0.8 && currentProgress < 0.99) return 0.005;
  return 0;
}

export function useFakeProgress({
  isAnimating,
  animationDuration = 200,
  incrementDuration = 800,
  minimum = 0.08,
}: UseFakeProgressOptions): UseFakeProgressReturn {
  const [prevIsAnimating, setPrevIsAnimating] = useState(isAnimating);
  const [progress, setProgress] = useState(isAnimating ? minimum : 0);
  const [isFinished, setIsFinished] = useState(!isAnimating);

  if (isAnimating !== prevIsAnimating) {
    setPrevIsAnimating(isAnimating);
    if (isAnimating) {
      setIsFinished(false);
      setProgress(minimum);
    } else {
      setProgress(1);
    }
  }

  useEffect(() => {
    if (isAnimating) {
      const intervalId = setInterval(() => {
        setProgress((prev) => {
          const next = prev + getIncrement(prev);
          return next >= 0.994 ? 0.994 : next;
        });
      }, incrementDuration);

      return () => clearInterval(intervalId);
    }

    if (!isFinished) {
      const timeoutId = setTimeout(() => {
        setIsFinished(true);
      }, animationDuration);

      return () => clearTimeout(timeoutId);
    }

    return undefined;
  }, [isAnimating, isFinished, incrementDuration, animationDuration]);

  return { progress, isFinished, animationDuration };
}
