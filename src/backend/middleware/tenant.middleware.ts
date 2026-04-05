import { NextRequest } from 'next/server';
import { Types } from 'mongoose';
import { getAuthPayload } from './auth.middleware';

export function resolveTenantFromReq(req: NextRequest, params?: any): string | null {
  // 1) Try path param
  const paramTenant = params?.tenantId || null;
  if (paramTenant && Types.ObjectId.isValid(paramTenant)) return paramTenant;

  // 2) Try header 'x-tenant-id'
  const headerTenant = req.headers.get('x-tenant-id');
  if (headerTenant && Types.ObjectId.isValid(headerTenant)) return headerTenant;

  // 3) Try token payload
  try {
    const payload = getAuthPayload(req);
    if (payload && payload.tenantId && Types.ObjectId.isValid(payload.tenantId)) return payload.tenantId as string;
  } catch (_) {
    // ignore
  }

  return null;
}
