// frontend/src/services/auth.service.js
const API_URL = 'http://localhost:3000'

// credentials: envia e recebe o cookie da sessão, que o JavaScript não consegue ler
function request(path, { method = 'GET', body } = {}) {
  return fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    ...(body && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
  })
}

export async function login(email, password) {
  const response = await request('/auth/login', { method: 'POST', body: { email, password } })

  if (!response.ok) throw new Error('Login falhou')
  return response.json()
}

export async function register(name, email, password) {
  const response = await request('/auth/register', { method: 'POST', body: { name, email, password } })

  if (!response.ok) {
    const data = await response.json()
    throw new Error(data.error || 'Erro ao cadastrar')
  }
  return response.json()
}

/** Usuário da sessão atual, ou null se ninguém estiver logado. */
export async function getCurrentUser() {
  const response = await request('/auth/me')

  if (!response.ok) return null
  return (await response.json()).user
}

export async function logout() {
  const response = await request('/auth/logout', { method: 'POST' })
  if (!response.ok) throw new Error('Não foi possível sair')
}
