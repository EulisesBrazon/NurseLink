import { registerUser, loginUser, verifyRefreshToken } from '../services/auth.service';

export async function register(payload: any) {
  return registerUser(payload);
}

export async function login(payload: any) {
  return loginUser(payload);
}

export async function verifyRefresh(token: string) {
  return verifyRefreshToken(token);
}
