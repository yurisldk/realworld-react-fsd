# Utility & State Parser Example

Use this pattern for pure functions such as URL state parsers (`home.state.ts`, `profile.state.ts`), schema validators (`validateSchema.ts`), and date/error helpers: small inline inputs, behavior-driven names, exact expected outputs, no module mocks.

```ts
import { describe, expect, it } from '@jest/globals';
import { parseHomeSearchParams } from '~pages/home/home.state';

describe('parseHomeSearchParams', () => {
  it('falls back to default pagination when params are missing or invalid', () => {
    const searchParams = new URLSearchParams('limit=0&offset=-5');

    const result = parseHomeSearchParams(searchParams);

    expect(result).toEqual({ limit: 10, offset: 0 });
  });

  it('prefers tag filter over personal feed when both are present', () => {
    const searchParams = new URLSearchParams('limit=20&offset=10&feed=personal&tag=react');

    const result = parseHomeSearchParams(searchParams);

    expect(result).toEqual({ limit: 20, offset: 10, tag: 'react' });
  });

  it.each(['', '   '])('ignores blank tag value %j', (rawTag) => {
    const searchParams = new URLSearchParams({ tag: rawTag });

    const result = parseHomeSearchParams(searchParams);

    expect(result).toEqual({ limit: 10, offset: 0 });
  });
});
```

For larger domain shapes, create a small local factory returning fresh objects and nested arrays per call so tests cannot leak mutations into each other.
