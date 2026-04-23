const SU = 'https://gryqwrjyiknuglfwruye.supabase.co';
const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdyeXF3cmp5aWtudWdsZndydXllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwNDgwMDUsImV4cCI6MjA4OTYyNDAwNX0.IrQ2CZUZvbZ8VvfakdA2XfgaQ7T2C7Dc9NfAfzA4wXI';

async function request(method: string, table: string, body?: any, params?: string) {
  const url = `${SU}/rest/v1/${table}${params ? `?${params}` : ''}`;
  const headers: Record<string, string> = {
    'apikey': SK,
    'Authorization': `Bearer ${SK}`,
    'Accept': 'application/json',
  };

  if (body) {
    headers['Content-Type'] = 'application/json';
    if (method === 'POST' || method === 'PATCH') {
      headers['Prefer'] = 'return=representation';
    }
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });

  const text = await response.text();
  if (!response.ok) {
    let errorMessage = text;
    try {
      const parsed = JSON.parse(text);
      errorMessage = parsed.message || text;
    } catch (e) {
      // Not JSON
    }
    throw new Error(errorMessage);
  }

  return text ? JSON.parse(text) : [];
}

export const db = {
  get: (table: string, params?: string) => request('GET', table, null, params),
  post: (table: string, body: any) => request('POST', table, body),
  patch: (table: string, body: any, params: string) => request('PATCH', table, body, params),
  delete: (table: string, params: string) => request('DELETE', table, null, params),
};

export async function uploadFile(file: File, bucket: string): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  const path = `${bucket}/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
  
  const res = await fetch(`${SU}/storage/v1/object/${path}`, {
    method: 'POST',
    headers: {
      'apikey': SK,
      'Authorization': `Bearer ${SK}`,
      'Content-Type': file.type,
      'x-upsert': 'true'
    },
    body: file
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: 'Erro desconhecido' }));
    throw new Error(errorData.message || 'Erro ao fazer upload da imagem');
  }

  return `${SU}/storage/v1/object/public/${path}`;
}
