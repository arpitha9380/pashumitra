import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Farms } from './pages/Farms';
import { Animals } from './pages/Animals';
import { AnimalDetail } from './pages/AnimalDetail';
import { Health } from './pages/Health';
import { Vaccinations } from './pages/Vaccinations';
import { Feed } from './pages/Feed';
import { MilkProduction } from './pages/MilkProduction';
import { Breeding } from './pages/Breeding';
import { Expenses } from './pages/Expenses';
import { Sales } from './pages/Sales';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { AIInsights } from './pages/AIInsights';
import { Workforce } from './pages/Workforce';
import { FarmMonitoring } from './pages/FarmMonitoring';
import { SuperAdmin } from './pages/SuperAdmin';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Dashboard & App Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/farms" element={<Farms />} />
                <Route path="/animals" element={<Animals />} />
                <Route path="/animals/:id" element={<AnimalDetail />} />
                <Route path="/health" element={<Health />} />
                <Route path="/vaccinations" element={<Vaccinations />} />
                <Route path="/feed" element={<Feed />} />
                <Route path="/milk" element={<MilkProduction />} />
                <Route path="/breeding" element={<Breeding />} />
                <Route path="/expenses" element={<Expenses />} />
                <Route path="/sales" element={<Sales />} />
                <Route path="/workforce" element={<Workforce />} />
                <Route path="/monitoring" element={<FarmMonitoring />} />
                <Route path="/admin" element={<SuperAdmin />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/ai-insights" element={<AIInsights />} />
              </Route>
            </Route>

            {/* Fallback Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
