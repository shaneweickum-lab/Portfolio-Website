import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = supabaseServer();

    const { data: cards, error } = await supabase
      .from('tarot_cards')
      .select('*')
      .order('arcana')
      .order('suit')
      .order('number');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(cards);
  } catch (error) {
    console.error('Tarot fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
