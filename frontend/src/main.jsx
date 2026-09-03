import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import './styles/index.css'
import './i18n' // Import i18n config

import { QueryClient, QueryClientProvider, QueryCache } from '@tanstack/react-query'
import { toast } from 'sonner'
import i18next from 'i18next'

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (error?.response?.status === 401) return;
      // Error message lives in data.error.message (standard envelope from handler.js)
      const message = error?.response?.data?.error?.message
                   || error?.response?.data?.message
                   || i18next.t('common.server_error');
      toast.error(message);
    }
  }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 10 * 1000,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
)
