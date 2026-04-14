import CredentialsProvider from 'next-auth/providers/credentials'
import type { NextAuthOptions } from 'next-auth'

export function parseUsers(raw: string): Record<string, string> {
  if (!raw.trim()) return {}
  return Object.fromEntries(
    raw.split(',').map((pair) => {
      const [user, pass] = pair.split(':')
      return [user.trim(), pass.trim()]
    })
  )
}

export function createAuthorize(authUsersEnv: string) {
  const users = parseUsers(authUsersEnv)
  return async function authorize(
    credentials: Record<string, string> | undefined
  ): Promise<{ id: string; name: string } | null> {
    if (!credentials?.username || !credentials?.password) return null
    const expectedPassword = users[credentials.username]
    if (!expectedPassword || expectedPassword !== credentials.password) return null
    return { id: credentials.username, name: credentials.username }
  }
}

export const authOptions: NextAuthOptions = {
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
