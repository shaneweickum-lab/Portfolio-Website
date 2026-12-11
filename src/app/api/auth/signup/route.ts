import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { createSession } from '@/lib/auth/client';
import bcrypt from 'bcryptjs';

interface SignupRequest {
  email: string;
  password: string;
  name: string;
  timezone?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: SignupRequest = await request.json();

    if (!body.email || !body.password || !body.name) {
      return NextResponse.json(
        { error: 'Email, password, and name required' },
        { status: 400 }
      );
    }

    if (body.password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    const supabase = supabaseServer();

    // Check if email already exists
    const { data: existingAuth } = await supabase
      .from('auth_users')
      .select('id')
      .eq('email', body.email)
      .single();

    if (existingAuth) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    }

    // Find or create client record
    let { data: existingClient } = await supabase
      .from('clients')
      .select('id, name, email')
      .eq('email', body.email)
      .single();

    let client: { id: string; name: string; email: string } | null = existingClient || null;

    if (!client) {
      const { data: newClient, error: clientError } = await supabase
        .from('clients')
        .insert({
          name: body.name,
          email: body.email,
          timezone: body.timezone,
        })
        .select()
        .single();

      if (clientError || !newClient) {
        return NextResponse.json(
          { error: 'Failed to create client record' },
          { status: 500 }
        );
      }

      client = newClient as any;
    }

    if (!client) {
      return NextResponse.json(
        { error: 'Failed to create client' },
        { status: 500 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(body.password, 10);

    // Create auth record
    const { data: auth, error: authError } = await supabase
      .from('auth_users')
      .insert({
        client_id: client.id,
        email: body.email,
        password_hash: passwordHash,
      })
      .select()
      .single();

    if (authError) {
      console.error('Auth creation error:', authError);
      return NextResponse.json(
        { error: 'Failed to create account' },
        { status: 500 }
      );
    }

    // Create journal settings with default retention (365 days)
    await supabase
      .from('journal_settings')
      .insert({
        client_id: client.id,
        retention_days: 365,
      });

    // Create session
    await createSession(client.id, body.email);

    return NextResponse.json(
      {
        client: {
          id: client.id,
          name: client.name,
          email: client.email,
        },
        message: 'Account created successfully',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
