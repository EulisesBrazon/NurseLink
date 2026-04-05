import { NextRequest } from 'next/server';
import { ZodSchema } from 'zod';

export function validate<T = any>(schema: ZodSchema<T>) {
  return async (req: NextRequest) => {
    const json = await req.json().catch(() => null);
    if (json === null) throw new Error('Invalid JSON body');
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      const err = parsed.error.format ? parsed.error.format() : parsed.error;
      throw new Error('Validation error: ' + JSON.stringify(err));
    }
    return parsed.data;
  };
}
