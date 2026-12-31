import { Link, Route, Routes } from 'react-router';
import { AccountPage } from './account/AccountPage';
import { AuthProvider } from './auth/AuthProvider';
import { GuestOnly, LoggedInOnly } from './auth/guards';
import { LoginPage } from './auth/LoginPage';
import { SignupPage } from './auth/SignupPage';
import { ChannelsPage } from './channels/ChannelsPage';
import { ConversationsPage } from './conversations/ConversationsPage';
import { DashboardLayout } from './dashboard/DashboardLayout';
import { OverviewPage } from './dashboard/OverviewPage';
import { DocumentsPage } from './documents/DocumentsPage';
import { OrdersPage } from './orders/OrdersPage';
import { ProductsPage } from './shop-settings/ProductsPage';
import { TicketsPage } from './tickets/TicketsPage';
import { ReportPage } from './reports/ReportPage';
import { TeachPage } from './teaching/TeachPage';
import { UsagePage } from './usage/UsagePage';
import { HomePage } from './home/HomePage';
import { PrivacyPage } from './privacy/PrivacyPage';
import { WidgetPage } from './widget/WidgetPage';

export function App() {
  return (
    <AuthProvider>
      <div className="scallops" aria-hidden="true" />
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route element={<GuestOnly />}>
          <Route path="signup" element={<SignupPage />} />
          <Route path="login" element={<LoginPage />} />
        </Route>
        <Route element={<LoggedInOnly />}>
          <Route path="dashboard" element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="widget" element={<WidgetPage />} />
            <Route path="channels" element={<ChannelsPage />} />
            <Route path="conversations/:id?" element={<ConversationsPage />} />
            <Route path="tickets" element={<TicketsPage />} />
            <Route path="teach" element={<TeachPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="reports" element={<ReportPage />} />
            <Route path="usage" element={<UsagePage />} />
            <Route path="account" element={<AccountPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}

function NotFoundPage() {
  return (
    <main className="page">
      <title>Page not found · AI Support Agent</title>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to the start page</Link>
      </p>
    </main>
  );
}
