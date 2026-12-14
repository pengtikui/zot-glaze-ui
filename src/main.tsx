import { BrowserRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { TooltipProvider } from '@/components/ui/tooltip'
import './styles/glaze.css'
import './styles/app.css'
import { App } from './App'
import { LanguageProvider } from './i18n/Language'
import { migratePreferences } from './storage'

try { migratePreferences(localStorage) } catch { /* Storage may be unavailable or full. */ }

const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } })

createRoot(document.getElementById('root')!).render(
  <BrowserRouter><QueryClientProvider client={client}>
    <LanguageProvider><TooltipProvider><App /></TooltipProvider></LanguageProvider>
  </QueryClientProvider></BrowserRouter>
)
