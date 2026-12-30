import { describe, expect, it } from '@jest/globals';
import * as zod from 'zod/mini';
import { validateSchema } from './validateSchema';

describe('validateSchema', () => {
  const UserSchema = zod.object({
    user: zod.object({
      email: zod.string().check(zod.minLength(1, 'is required')),
      password: zod.string().check(zod.minLength(6, 'is too short')),
    }),
  });

  it('returns parsed data when validation succeeds', () => {
    const result = validateSchema(UserSchema, {
      user: { email: 'reader@example.com', password: 'secret' },
    });

    expect(result).toEqual({
      ok: true,
      data: { user: { email: 'reader@example.com', password: 'secret' } },
    });
  });

  it('strips the outer wrapper key and aggregates issues per field', () => {
    const result = validateSchema(UserSchema, {
      user: { email: '', password: '123' },
    });

    expect(result).toEqual({
      ok: false,
      errors: {
        email: ['is required'],
        password: ['is too short'],
      },
    });
  });

  it('maps root-level validation issues to the body field', () => {
    const RootStringSchema = zod.string().check(zod.minLength(1, 'cannot be empty'));

    const result = validateSchema(RootStringSchema, '');

    expect(result).toEqual({
      ok: false,
      errors: {
        body: ['cannot be empty'],
      },
    });
  });
});
