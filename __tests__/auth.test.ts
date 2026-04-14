import { parseUsers, createAuthorize } from '@/lib/auth'

describe('parseUsers', () => {
  it('parsea un solo usuario', () => {
    const users = parseUsers('admin:secret123')
    expect(users).toEqual({ admin: 'secret123' })
  })

  it('parsea múltiples usuarios separados por coma', () => {
    const users = parseUsers('admin:pass1,viewer:pass2')
    expect(users).toEqual({ admin: 'pass1', viewer: 'pass2' })
  })

  it('devuelve objeto vacío si el string está vacío', () => {
    const users = parseUsers('')
    expect(users).toEqual({})
  })

  it('ignora espacios alrededor de usuario y contraseña', () => {
    const users = parseUsers(' admin : pass1 ')
    expect(users).toEqual({ admin: 'pass1' })
  })

  it('ignora entradas sin dos puntos', () => {
    const users = parseUsers('admin:pass1,malformed,viewer:pass2')
    expect(users).toEqual({ admin: 'pass1', viewer: 'pass2' })
  })

  it('preserva dos puntos dentro de la contraseña', () => {
    const users = parseUsers('admin:p@ss:word')
    expect(users).toEqual({ admin: 'p@ss:word' })
  })
})

describe('createAuthorize', () => {
  const authorize = createAuthorize('admin:pass1,viewer:pass2')

  it('devuelve usuario cuando credenciales son correctas', async () => {
    const result = await authorize({ username: 'admin', password: 'pass1' })
    expect(result).toEqual({ id: 'admin', name: 'admin' })
  })

  it('devuelve null cuando la contraseña es incorrecta', async () => {
    const result = await authorize({ username: 'admin', password: 'wrong' })
    expect(result).toBeNull()
  })

  it('devuelve null cuando el usuario no existe', async () => {
    const result = await authorize({ username: 'unknown', password: 'pass1' })
    expect(result).toBeNull()
  })

  it('devuelve null cuando no hay credenciales', async () => {
    const result = await authorize(undefined)
    expect(result).toBeNull()
  })
})
