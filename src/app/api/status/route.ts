import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    hasServerApiKey: Boolean(process.env.FACEIT_API_KEY?.trim()),
  });
}

