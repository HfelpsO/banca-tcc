// Endereço do JSON Server (npm run api)
const BASE_URL = 'http://localhost:3001';

// Função genérica usada por todos os services
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const resp = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) throw new Error(`Erro ${resp.status} em ${path}`);
  return resp.json() as Promise<T>;
}

// CRUD genérico de uma coleção do JSON Server (ex.: crud<Sala>('/salas'))
export function crud<T>(rota: string) {
  return {
    listar: (filtro = '') => request<T[]>(`${rota}${filtro}`),
    buscarPorId: (id: number, filtro = '') => request<T>(`${rota}/${id}${filtro}`),
    criar: (dados: Omit<T, 'id'>) => request<T>(rota, { method: 'POST', body: JSON.stringify(dados) }),
    atualizar: (id: number, dados: Partial<T>) =>
      request<T>(`${rota}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
    excluir: (id: number) => request<void>(`${rota}/${id}`, { method: 'DELETE' }),
  };
}
