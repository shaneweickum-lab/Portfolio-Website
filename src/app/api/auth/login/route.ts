import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { createSession } from '@/lib/auth/client';
import bcrypt from 'bcryptjs';

interface LoginRequest {
  email: string;
  password: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: LoginRequest = await request.json();

    if (!body.email || !body.password) {
      return NextResponse.json(
        { error: 'Email and password required' },
        { status: 400 }
      );
    }

    const supabase = supabaseServer();

    // Get auth record
    const { data: auth, error: authError } = await supabase
      .from('auth_users')
      .select(`
        id,
        email,
        password_hash,
        client:clients(id, name, email, timezone)
      `)
      .eq('email', body.email)
      .single();

    if (authError || !auth) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password
    const isValid = await bcrypt.compare(body.password, auth.password_hash);

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Create session
    const client = auth.client as any;
    await createSession(client.id, body.email);

    return NextResponse.json(
      {
        client: {
          id: client.id,
          name: client.name,
          email: client.email,
        },
        message: 'Logged in successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
