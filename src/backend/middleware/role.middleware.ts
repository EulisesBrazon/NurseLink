import { NextRequest } from 'next/server';
import { getAuthPayload } from './auth.middleware';
import { Role } from '../types/roles.types';

export function requireRole(allowed: Role[] | Role) {
  const allowedRoles = Array.isArray(allowed) ? allowed : [allowed];
  return (req: NextRequest) => {
    const payload = getAuthPayload(req);
    if (!payload) throw new Error('Unauthorized');
    const role = payload.role as Role;
    if (!role || !allowedRoles.includes(role)) throw new Error('Forbidden');
    return payload;
  };
}
