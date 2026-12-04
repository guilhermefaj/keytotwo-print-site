import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { AuthGate } from './AuthGate'
import { Layout } from './Layout'
import { BlogPage } from './pages/Blog'
import { CatalogPage } from './pages/Catalog'
import { DiscountsPage, PartnersPage } from './pages/Discounts'
import { AlertsPage } from './pages/Alerts'
import { MetricsPage } from './pages/Metrics'
import { NotFoundPage } from './pages/NotFound'
import { OrdersPage } from './pages/Orders'
import { FollowUpPage } from './pages/FollowUp'
import { TeamPage } from './pages/Team'
import { UsersPage } from './pages/Users'
import { AppWaitlistPage } from './pages/AppWaitlist'
import { VisitsPage } from './pages/Visits'
import './admin.css'

// Roteador de dados: o editor do blog pergunta antes de sair com mudanças sem salvar (useBlocker).
// O editor (com o markdown-it) só carrega quando alguém abre um post; a ficha de uma conta, quando alguém abre a conta.
const router = createBrowserRouter([{
  element: <Layout />,
  children: [
    { index: true, element: <MetricsPage /> },
    { path: 'visitas', element: <VisitsPage /> },
    { path: 'atencao', element: <AlertsPage /> },
    { path: 'blog', element: <BlogPage /> },
    { path: 'blog/novo', lazy: async () => ({ Component: (await import('./pages/BlogEditor')).BlogEditorRoute }) },
    { path: 'blog/:id', lazy: async () => ({ Component: (await import('./pages/BlogEditor')).BlogEditorRoute }) },
    { path: 'pedidos', element: <OrdersPage /> },
    { path: 'pedidos/:id', lazy: async () => ({ Component: (await import('./pages/Order')).OrderRoute }) },
    { path: 'catalogo', element: <CatalogPage /> },
    { path: 'catalogo/:code', lazy: async () => ({ Component: (await import('./pages/Product')).ProductRoute }) },
    { path: 'cupons', element: <DiscountsPage /> },
    { path: 'cupons/parceiros', element: <PartnersPage /> },
    { path: 'cupons/parceiros/:id', lazy: async () => ({ Component: (await import('./pages/Partner')).PartnerRoute }) },
    { path: 'usuarios', element: <UsersPage /> },
    { path: 'usuarios/acompanhamento', element: <FollowUpPage /> },
    { path: 'usuarios/lista-do-app', element: <AppWaitlistPage /> },
    { path: 'usuarios/equipe', element: <TeamPage /> },
    { path: 'usuarios/:id', lazy: async () => ({ Component: (await import('./pages/User')).UserRoute }) },
    { path: '*', element: <NotFoundPage /> },
  ],
}])

createRoot(document.getElementById('admin')!).render(
  <AuthGate>
    <RouterProvider router={router} />
  </AuthGate>,
)
