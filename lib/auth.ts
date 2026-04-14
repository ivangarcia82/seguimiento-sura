import { timingSafeEqual } from 'crypto'
import CredentialsProvider from 'next-auth/providers/credentials'
import type { NextAuthOptions } from 'next-auth'

export function parseUsers(raw: string): Record<string, string> {
  if (!raw.trim()) return {}
  return Object.fromEntries(
    raw.split(',').flatMap((pair) => {
      const sep = pair.indexOf(':')
      if (sep === -1) return [] // skip malformed entries without colon
      const user = pair.slice(0, sep).trim()
      const pass = pair.slice(sep + 1).trim()
      if (!user) return [] // skip entries with empty username
      return [[user, pass]]
    })
  )
}

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  return timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

export function createAuthorize(authUsersEnv: string) {
  const users = parseUsers(authUsersEnv)
  return async function authorize(
    credentials: Record<string, string> | undefined
  ): Promise<{ id: string; name: string } | null> {
    if (!credentials?.username || !credentials?.password) return null
    const expectedPassword = users[credentials.username]
    if (!expectedPassword || !safeCompare(expectedPassword, credentials.password)) return null
    return { id: credentials.username, name: credentials.username }
  }
}

if (process.env.NODE_ENV !== 'test') {
  if (!process.env.NEXTAUTH_SECRET) {
    throw new Error('Missing required env var: NEXTAUTH_SECRET must be set')
  }
  if (!process.env.AUTH_USERS) {
    throw new Error('Missing required env var: AUTH_USERS must be set (e.g. admin:password)')
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Usuario', type: 'text' },
        password: { label: 'Contraseña', type: 'password' },
      },
      authorize: createAuthorize(process.env.AUTH_USERS ?? ''),
    }),
  ],
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
}
