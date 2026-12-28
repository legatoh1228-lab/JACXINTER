import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminPrintPage } from './pages/AdminPrintPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { PricingPage } from './pages/PricingPage';
import { ShopPage } from './pages/ShopPage';

/**
 * Portafolio interno JAC Motors Venezuela y Simulador de 7 Planes Oficiales (acceso libre).
 * El Panel de Administrador (#/admin) y Planillas (#/admin-print) requieren inicio de sesión
 * administrativo verificado.
 */
function AppRouter() {
  const { route } = useApp();

  switch (route) {
    case 'pricing':
      return <PricingPage />;
    case 'how-it-works':
      return <HowItWorksPage />;
    case 'admin':
      return <AdminDashboardPage />;
    case 'admin-print':
      return <AdminPrintPage />;
    case 'shop':
    default:
      return <ShopPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
