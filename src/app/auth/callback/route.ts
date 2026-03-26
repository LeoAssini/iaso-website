import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

type CookieToSet = { name: string; value: string; options?: object }

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  const cookieStore = await cookies()
  const rawNext = cookieStore.get('auth_next')?.value
  const next = rawNext ? decodeURIComponent(rawNext) : '/'

  const errResponse = NextResponse.redirect(`${origin}/?error=auth`)
  errResponse.cookies.delete('auth_next')

  if (!code) return errResponse

  // Bug fix: session cookies must be written directly onto the redirect response.
  // Previously, cookies were set via cookieStore (next/headers), but those are NOT
  // included in a returned NextResponse.redirect(). The browser never received the
  // session tokens, so the client-side Supabase had no auth state.
  const response = NextResponse.redirect(`${origin}${next}`)
  response.cookies.delete('auth_next')

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(
              name,
              value,
              options as Parameters<typeof response.cookies.set>[2]
            )
          )
        },
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return errResponse

  // Redirect unapproved users to the pending page instead of the original destination
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_approved, is_admin')
      .eq('id', user.id)
      .single()

    if (profile && !profile.is_admin && !profile.is_approved) {
      const pendingResponse = NextResponse.redirect(`${origin}/pending-approval`)
      response.cookies.getAll().forEach((c) =>
        pendingResponse.cookies.set(c.name, c.value)
      )
      pendingResponse.cookies.delete('auth_next')
      return pendingResponse
    }
  }

  return response
}
