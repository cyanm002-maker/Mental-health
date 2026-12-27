import type { VisibilityMode } from '@campuscare/shared-contracts';

/**
 * Supabase Cloud Integration Scaffold (Frontend-First Mode)
 * ----------------------------------------------------------
 * Right now this app runs cleanly in Frontend Preview mode so you can inspect
 * every screen without needing live database credentials yet.
 *
 * When you are ready to connect Supabase Cloud:
 * 1. Create a project at https://supabase.com
 * 2. Copy apps/web/.env.local.example -> apps/web/.env.local and fill in:
 *      NEXT_PUBLIC_SUPABASE_URL
 *      NEXT_PUBLIC_SUPABASE_ANON_KEY
 * 3. Install `@supabase/supabase-js` in apps/web (optional for full SDK features),
 *    or keep using the built-in Supabase Auth REST endpoints below!
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  const url = SUPABASE_URL.toLowerCase();
  const key = SUPABASE_ANON_KEY.toLowerCase();
  return Boolean(
    url &&
      key &&
      !url.includes('your-project') &&
      !url.includes('your_project') &&
      !key.includes('your-anon-key') &&
      !key.includes('your_supabase_anon_key'),
  );
}

export interface AuthResult {
  ok: boolean;
  mode: 'supabase' | 'preview';
  displayName?: string;
  email?: string;
  visibility?: VisibilityMode;
  accessToken?: string;
  message: string;
}

export async function signInWithSupabaseOrPreview(params: {
  email: string;
  password: string;
  preferredVisibility: VisibilityMode;
}): Promise<AuthResult> {
  const { email, password, preferredVisibility } = params;

  if (!isSupabaseConfigured()) {
    const inferredName = email.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Student';
    const capitalized = inferredName
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

    return {
      ok: true,
      mode: 'preview',
      displayName: capitalized,
      email,
      visibility: preferredVisibility,
      message: 'Signed in using Frontend Preview mode. Ready to connect Supabase Cloud.',
    };
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ email, password }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      error_description?: string;
      msg?: string;
      user?: {
        email?: string;
        user_metadata?: {
          full_name?: string;
          default_visibility?: VisibilityMode;
        };
      };
    };

    if (!res.ok) {
      return {
        ok: false,
        mode: 'supabase',
        message: data.error_description ?? data.msg ?? 'Supabase sign-in failed.',
      };
    }

    return {
      ok: true,
      mode: 'supabase',
      displayName: data.user?.user_metadata?.full_name ?? email.split('@')[0] ?? 'Student',
      email: data.user?.email ?? email,
      visibility: data.user?.user_metadata?.default_visibility ?? preferredVisibility,
      accessToken: data.access_token,
      message: 'Authenticated with Supabase Cloud.',
    };
  } catch {
    return {
      ok: false,
      mode: 'supabase',
      message: 'Could not reach Supabase Auth. Check your NEXT_PUBLIC_SUPABASE_URL.',
    };
  }
}

export async function signUpWithSupabaseOrPreview(params: {
  fullName: string;
  email: string;
  password: string;
  preferredVisibility: VisibilityMode;
}): Promise<AuthResult> {
  const { fullName, email, password, preferredVisibility } = params;

  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      mode: 'preview',
      displayName: fullName.trim() || 'Student',
      email,
      visibility: preferredVisibility,
      message: 'Account created in Frontend Preview mode. Ready to connect Supabase Cloud.',
    };
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        email,
        password,
        data: {
          full_name: fullName.trim(),
          default_visibility: preferredVisibility,
        },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      error_description?: string;
      msg?: string;
      user?: {
        email?: string;
      };
    };

    if (!res.ok) {
      return {
        ok: false,
        mode: 'supabase',
        message: data.error_description ?? data.msg ?? 'Supabase sign-up failed.',
      };
    }

    return {
      ok: true,
      mode: 'supabase',
      displayName: fullName.trim(),
      email: data.user?.email ?? email,
      visibility: preferredVisibility,
      accessToken: data.access_token,
      message: data.access_token
        ? 'Account created and signed in with Supabase Cloud.'
        : 'Account created! Please check your email to confirm your Supabase account.',
    };
  } catch {
    return {
      ok: false,
      mode: 'supabase',
      message: 'Could not reach Supabase Auth. Check your NEXT_PUBLIC_SUPABASE_URL.',
    };
  }
}
