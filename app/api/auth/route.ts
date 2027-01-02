import { NextRequest, NextResponse } from 'next/server';
import { verifyTelegramInitData, signSession } from '@/lib/telegramAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const allowedUserId = process.env.TELEGRAM_ALLOWED_USER_ID;
  if (!botToken || !allowedUserId) {
    return NextResponse.json({ error: 'La autenticación todavía no está configurada en el servidor.' }, { status: 503 });
  }

  let body: { initData?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const user = verifyTelegramInitData(body.initData || '', botToken);
  if (!user) return NextResponse.json({ error: 'No se pudo verificar tu sesión de Telegram.' }, { status: 401 });
  if (user.id !== allowedUserId) return NextResponse.json({ error: 'Acceso privado: esta etapa está habilitada únicamente para el administrador.' }, { status: 403 });

  const token = signSession({ id: user.id, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 }, botToken);
  const response = NextResponse.json({ ok: true, firstName: user.firstName });
  response.cookies.set('afinidad_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
  return response;
}
