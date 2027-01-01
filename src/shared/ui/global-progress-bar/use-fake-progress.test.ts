import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFakeProgress } from './use-fake-progress';

describe('useFakeProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts finished with zero progress when mounted idle', () => {
    const { result } = renderHook(() => useFakeProgress({ isAnimating: false }));

    expect(result.current.isFinished).toBe(true);
    expect(result.current.progress).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts at minimum, advances on interval, and finishes after animationDuration when stopped', () => {
    const { result, rerender } = renderHook(
      ({ isAnimating }) =>
        useFakeProgress({
          isAnimating,
          animationDuration: 200,
          incrementDuration: 800,
          minimum: 0.08,
        }),
      { initialProps: { isAnimating: true } },
    );

    expect(result.current.isFinished).toBe(false);
    expect(result.current.progress).toBe(0.08);

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(result.current.progress).toBeGreaterThan(0.08);
    expect(result.current.progress).toBeLessThan(1);

    rerender({ isAnimating: false });

    expect(result.current.progress).toBe(1);
    expect(result.current.isFinished).toBe(false);

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(result.current.isFinished).toBe(true);
  });
});
