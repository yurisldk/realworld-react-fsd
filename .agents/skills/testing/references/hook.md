# Hook Example

With React 19 and `@testing-library/react` 16, import `renderHook` and `act` directly from `@testing-library/react`. Use fake timers only when testing time-based behavior (such as `useFakeProgress`), and always restore real timers in `afterEach`.

```ts
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react';
import { useFakeProgress } from '~shared/ui/global-progress-bar/use-fake-progress';

describe('useFakeProgress', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('advances while animating and finishes after animation completes', () => {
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
    expect(result.current.progress).toBeGreaterThanOrEqual(0.08);

    const initialProgress = result.current.progress;
    act(() => {
      jest.advanceTimersByTime(800);
    });

    expect(result.current.progress).toBeGreaterThan(initialProgress);

    rerender({ isAnimating: false });
    expect(result.current.progress).toBe(1);

    act(() => {
      jest.advanceTimersByTime(200);
    });

    expect(result.current.isFinished).toBe(true);
  });
});
```

For async race tests, hold requests with controlled deferred promises and resolve them in the exact order needed inside `act`; never rely on `setTimeout` delays to guess completion order.
