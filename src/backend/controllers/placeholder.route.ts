// This file is intentionally small to serve as a placeholder example for Next.js route handlers.
export const GET = async () => {
  return new Response(JSON.stringify({ message: 'ok' }), { status: 200 });
};
