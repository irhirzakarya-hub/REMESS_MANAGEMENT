import { toast } from 'sonner';
import i18next from 'i18next';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

async function fetchClient(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  
  let finalEndpoint = endpoint;
  if (options.params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(options.params)) {
      if (value !== undefined && value !== null && value !== '') {
        if (typeof value === 'object') {
          searchParams.append(key, JSON.stringify(value));
        } else {
          searchParams.append(key, value);
        }
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      finalEndpoint += (finalEndpoint.includes('?') ? '&' : '?') + queryString;
    }
  }
  
  const headers = {
    ...options.headers,
    'Accept': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // If body is JSON, stringify and add content-type
  let body = options.data;
  if (body && !(body instanceof FormData)) {
    body = JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  } else if (body instanceof FormData) {
    // FormData doesn't need Content-Type, browser sets it automatically with boundary
  }

  const config = {
    method: options.method || 'GET',
    headers,
    body,
  };

  try {
    const response = await fetch(`${baseURL}${finalEndpoint}`, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMessage = data?.error?.message || data?.message;
      const isAuthError = response.status === 401 || (response.status === 403 && data?.error?.message === 'auth.user_blocked');

      if (isAuthError) {
        if (response.status === 401 && !options._retry) {
          options._retry = true;
          
          if (isRefreshing) {
            return new Promise(function(resolve, reject) {
              failedQueue.push({ resolve, reject });
            }).then(newToken => {
              return fetchClient(endpoint, options);
            }).catch(err => {
              return Promise.reject(err);
            });
          }

          const refreshToken = localStorage.getItem('refreshToken');
          
          if (refreshToken) {
            isRefreshing = true;
            try {
              const refreshRes = await fetch(`${baseURL}/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken })
              });
              
              const refreshData = await refreshRes.json().catch(() => ({}));
              
              if (refreshRes.ok && refreshData?.data?.accessToken) {
                localStorage.setItem('token', refreshData.data.accessToken);
                if (refreshData.data.refreshToken) {
                  localStorage.setItem('refreshToken', refreshData.data.refreshToken);
                }
                
                isRefreshing = false;
                processQueue(null, refreshData.data.accessToken);
                
                // Retry original request with the new token
                return fetchClient(endpoint, options);
              }
            } catch (e) {
              // Refresh failed, proceed to normal logout
            }
            
            isRefreshing = false;
            processQueue(new Error('Refresh failed'));
          }
        }

        // Logout
        const message = errorMessage || i18next.t('auth.user_blocked');
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');

        if (window.location.pathname !== '/login') {
          toast.error(message);
          setTimeout(() => {
            window.location.href = '/login';
          }, 1000);
        }
      }

      // Mimic axios error shape
      return Promise.reject({
        response: {
          status: response.status,
          data
        }
      });
    }

    // Success response interceptor — message lives inside data.data (envelope) or at top-level (direct json)
    const method = config.method.toLowerCase();
    const successMessage = data?.data?.message || data?.message;
    if (['post', 'put', 'delete', 'patch'].includes(method) && data?.success && successMessage) {
      toast.success(successMessage);
    }

    // Mimic axios response shape
    return { data, status: response.status };

  } catch (error) {
    return Promise.reject(error);
  }
}

const api = {
  get: (url, config) => fetchClient(url, { method: 'GET', ...config }),
  post: (url, data, config) => fetchClient(url, { method: 'POST', data, ...config }),
  put: (url, data, config) => fetchClient(url, { method: 'PUT', data, ...config }),
  patch: (url, data, config) => fetchClient(url, { method: 'PATCH', data, ...config }),
  delete: (url, config) => fetchClient(url, { method: 'DELETE', ...config })
};

export default api;
