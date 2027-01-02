import { NextRequest, NextResponse } from 'next/server';

async function hmac(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function middleware(req: NextRequest) {
  const secret = process.env.TELEGRAM_BOT_TOKEN;
  const allowedUserId = process.env.TELEGRAM_ALLOWED_USER_ID;
  if (!secret || !allowedUserId) {
    return NextResponse.json({ error: 'Autenticación no configurada.' }, { status: 503 });
  }

  const token = req.cookies.get('afinidad_session')?.value || '';
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra) return NextResponse.json({ error: 'Acceso no autorizado.' }, { status: 401 });

  const expected = await hmac(secret, encoded);
  if (signature !== expected) return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });

  try {
    const payload = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')));
    if (String(payload.id) !== allowedUserId || !Number.isFinite(payload.exp) || payload.exp < Date.now() / 1000) {
      return NextResponse.json({ error: 'Sesión vencida o sin permisos.' }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/chat/:path*', '/api/girlfriend/:path*'],
};
