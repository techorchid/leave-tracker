import { NextResponse, NextRequest } from 'next/server';
import { getConfig, saveConfig } from '@/lib/data';

export async function GET() {
  const config = await getConfig();
  return NextResponse.json(config);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  await saveConfig(body);
  return NextResponse.json({ message: 'Config updated' });
}
