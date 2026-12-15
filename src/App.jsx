import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClientInstance = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
})
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'
import PrivacyPolicy from './pages/PrivacyPolicy'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Marketing from './pages/Marketing/Marketing'
import DashboardHome from './pages/DashboardHome'
import Pipeline from './pages/Sales/Pipeline'
import DealDetail from './pages/Sales/DealDetail'
import SalesDashboard from './pages/Sales/SalesDashboard'
import CompletedDeals from './pages/Sales/CompletedDeals'
import SalesMail from './pages/Sales/SalesMail'
import DeletedDeals from './pages/Sales/DeletedDeals'
import SalesLeave from './pages/Sales/SalesLeave'
import Tickets from './pages/Service/Tickets'
import Notes from './pages/Collaboration/Notes'
import SalesTeam from './pages/Teams/SalesTeam'
import SalesPersonDetails from './pages/Teams/SalesPersonDetails'
import MarketingTeam from './pages/Teams/MarketingTeam'
import GrowthTeam from './pages/Teams/GrowthTeam'
import OperationsTeam from './pages/Teams/OperationsTeam'
import TechTeam from './pages/Teams/TechTeam'
import HRTeam from './pages/Teams/HRTeam'
import MyProfile from './pages/MyProfile'
import { ToastProvider } from './components/ToastProvider'
import TeamMemberDetail from './components/TeamMemberDetail'
import Settings from './pages/Settings'

import ActivityDashboard from './pages/Activity/ActivityDashboard'
import ActivityLive from './pages/Activity/ActivityLive'
import ActivityUserDetail from './pages/Activity/ActivityUserDetail'
import ActivityAllowedDomains from './pages/Activity/ActivityAllowedDomains'

import ActivitiesPage from './pages/Marketing/ActivitiesPage'
import SalesMarketingActivities from './pages/Sales/SalesMarketingActivities'
import EmailSequences from './pages/Marketing/EmailSequences'
import CreateSequence from './pages/Marketing/CreateSequence'
import SequenceBuilder from './pages/Marketing/SequenceBuilder'
import FinanceHub from './pages/Finance/FinanceHub'
import PayslipGenerator from './pages/Finance/PayslipGenerator'
import InvoiceDashboard from '@/invoice/pages/Dashboard'
import Invoices from '@/invoice/pages/Invoices'
import InvoiceForm from '@/invoice/pages/InvoiceForm'
import InvoiceView from '@/invoice/pages/InvoiceView'
import PublicInvoice from '@/invoice/pages/PublicInvoice'
import InvoiceCustomers from '@/invoice/pages/Customers'
import InvoicePayments from '@/invoice/pages/Payments'
import InvoiceProducts from '@/invoice/pages/Products'
import InvoiceSettings from '@/invoice/pages/Settings'
import RecurringInvoices from '@/invoice/pages/RecurringInvoices'
import InvoiceLayout from '@/invoice/components/InvoiceLayout'
import ErrorBoundary from './components/ErrorBoundary'
import { Toaster } from 'sonner'

function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ToastProvider>
          <Toaster position="top-center" richColors />
          <ErrorBoundary>
            <Navbar />
            <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardHome />} />
              <Route path="marketing" element={<Marketing />} />
              <Route path="sales" element={<Pipeline />} />
              <Route path="sales-dashboard" element={<SalesDashboard />} />
              <Route path="sales/mail" element={<SalesMail />} />
              <Route path="sales/completed" element={<CompletedDeals />} />
              <Route path="sales/deleted" element={<DeletedDeals />} />
              <Route path="sales/deals/:id" element={<DealDetail />} />
              <Route path="sales-team" element={<SalesTeam />} />
              <Route path="sales-team/details" element={<SalesPersonDetails />} />
              <Route path="marketing-team" element={<MarketingTeam />} />
              <Route path="growth-team" element={<GrowthTeam />} />
              <Route path="operations-team" element={<OperationsTeam />} />
              <Route path="tech-team" element={<TechTeam />} />
              <Route path="hr-team" element={<HRTeam />} />
              <Route path="my-profile" element={<MyProfile />} />
              <Route path="team/:id" element={<TeamMemberDetail />} />
              <Route path="settings" element={<Settings />} />

              <Route path="activity" element={<ActivityDashboard />} />
              <Route path="activity/live" element={<ActivityLive />} />
              <Route path="activity/user/:userId" element={<ActivityUserDetail />} />
              <Route path="activity/allowed-domains" element={<ActivityAllowedDomains />} />

              <Route path="marketing-team/activities" element={<ActivitiesPage />} />
              <Route path="marketing-team/sequences" element={<EmailSequences />} />
              <Route path="marketing-team/sequences/new" element={<CreateSequence />} />
              <Route path="marketing-team/sequences/:id" element={<SequenceBuilder />} />
              <Route path="sales/activities" element={<SalesMarketingActivities />} />
              <Route path="sales/leave" element={<SalesLeave />} />
              <Route path="leave" element={<SalesLeave />} />
              <Route path="tickets" element={<Tickets />} />

              <Route path="sales-dashboard/sequences" element={<EmailSequences />} />
              <Route path="sales-dashboard/sequences/new" element={<CreateSequence />} />
              <Route path="sales-dashboard/sequences/:id" element={<SequenceBuilder />} />
              <Route path="finance" element={<FinanceHub />} />
              <Route path="finance/payslip-generator" element={<PayslipGenerator />} />
              <Route path="finance/invoice-generator" element={<InvoiceLayout />}>
                <Route index element={<InvoiceForm />} />
                <Route path="dashboard" element={<InvoiceDashboard />} />
                <Route path="list" element={<Invoices />} />
                <Route path="recurring" element={<RecurringInvoices />} />
                <Route path="list/:id" element={<InvoiceView />} />
                <Route path="list/:id/edit" element={<InvoiceForm />} />
                <Route path=":id/edit" element={<InvoiceForm />} />
                <Route path=":id" element={<InvoiceView />} />
                <Route path="customers" element={<InvoiceCustomers />} />
                <Route path="payments" element={<InvoicePayments />} />
                <Route path="catalog" element={<InvoiceProducts />} />
                <Route path="settings" element={<InvoiceSettings />} />
              </Route>
            </Route>
            <Route path="/invoices" element={<Navigate to="/dashboard/finance/invoice-generator/list" replace />} />
            <Route path="/invoice/:id/public" element={<PublicInvoice />} />
          </Routes>
          </ErrorBoundary>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
export default App
