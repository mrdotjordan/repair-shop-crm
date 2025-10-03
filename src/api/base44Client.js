const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function http(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  
  // Add auth token if available
  const token = localStorage.getItem('auth_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  console.log(`API ${method} ${path}`, { headers, body });
  
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  
  console.log(`API response:`, res.status, res.statusText);
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    console.error('API error:', err);
    throw new Error(err.error || 'Request failed')
  }
  const result = await res.json();
  console.log('API result:', result);
  return result;
}

function makeResource(resourcePath) {
  return {
    async list(orderBy, limit) {
      const q = new URLSearchParams();
      if (orderBy) q.set('orderBy', orderBy);
      if (limit) q.set('limit', String(limit));
      const qs = q.toString();
      return http('GET', `/${resourcePath}${qs ? `?${qs}` : ''}`);
    },
    async get(id) { return http('GET', `/${resourcePath}/${id}`); },
    async create(data) { return http('POST', `/${resourcePath}`, data); },
    async update(id, data) { return http('PUT', `/${resourcePath}/${id}`, data); },
    async delete(id) { return http('DELETE', `/${resourcePath}/${id}`); },
  }
}

export const base44 = {
  entities: {
    Customer: makeResource('customers'),
    RepairTicket: makeResource('repair-tickets'),
    InventoryItem: makeResource('inventory-items'),
    RepairLog: makeResource('repair-logs'),
    Invoice: makeResource('invoices'),
    Settings: {
      async list() { return http('GET', '/settings'); },
      async get() { return http('GET', '/settings'); },
      async update(data) { return http('PUT', '/settings', data); },
    },
    PurchaseOrder: makeResource('purchase-orders'),
    ReassignmentRequest: makeResource('reassignment-requests'),
    ShopAsset: makeResource('shop-assets'),
  },
  auth: {
    async list() { return http('GET', '/users'); },
    async me() { return http('GET', '/users/me'); },
    async create(data) { return http('POST', '/users', data); },
    async update(id, data) { return http('PUT', `/users/${id}`, data); },
    async delete(id) { return http('DELETE', `/users/${id}`); },
    async login(username, password) { return http('POST', '/login', { username, password }); },
  },
  integrations: {
    Core: {
      InvokeLLM: async () => { throw new Error('Not implemented in local backend'); },
      SendEmail: async () => { throw new Error('Not implemented in local backend'); },
      UploadFile: async ({ file }) => {
        const formData = new FormData()
        formData.append('file', file)
        
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        })
        
        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`)
        }
        
        return await response.json()
      },
      GenerateImage: async () => { throw new Error('Not implemented in local backend'); },
      ExtractDataFromUploadedFile: async () => { throw new Error('Not implemented in local backend'); },
      CreateFileSignedUrl: async () => { throw new Error('Not implemented in local backend'); },
      UploadPrivateFile: async () => { throw new Error('Not implemented in local backend'); },
    }
  }
};
