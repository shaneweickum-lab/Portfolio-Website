import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = supabaseServer();

    const { data: hexagrams, error } = await supabase
      .from('iching_hexagrams')
      .select('*')
      .order('number');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(hexagrams);
  } catch (error) {
    console.error('I Ching fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
