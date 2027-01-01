import { Link, Outlet, Route, Routes } from 'react-router';
import { AboutPage } from './about/AboutPage';
import { AccountPage } from './account/AccountPage';
import { AuthProvider } from './auth/AuthProvider';
import { GuestOnly, LoggedInOnly, RoleOnly } from './auth/guards';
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
import { JoinPage } from './team/JoinPage';
import { TeamPage } from './team/TeamPage';
import { TeachPage } from './teaching/TeachPage';
import { ThemeSwitch } from './theme/ThemeSwitch';
import { UsagePage } from './usage/UsagePage';
import { HomePage } from './home/HomePage';
import { PrivacyPage } from './privacy/PrivacyPage';
import { WakeScene } from './wake/WakeScene';
import { WidgetPage } from './widget/WidgetPage';

export function App() {
  return (
    <AuthProvider>
      <WakeScene />
      <div className="scallops" aria-hidden="true" />
      <Routes>
        <Route index element={<HomePage />} />
        <Route element={<PlainLayout />}>
          <Route path="about" element={<AboutPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="join" element={<JoinPage />} />
          <Route element={<GuestOnly />}>
            <Route path="signup" element={<SignupPage />} />
            <Route path="login" element={<LoginPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<LoggedInOnly />}>
          <Route path="dashboard" element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="conversations/:id?" element={<ConversationsPage />} />
            <Route path="tickets" element={<TicketsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route element={<RoleOnly role="manager" />}>
              <Route path="documents" element={<DocumentsPage />} />
              <Route path="widget" element={<WidgetPage />} />
              <Route path="teach" element={<TeachPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="reports" element={<ReportPage />} />
              <Route path="usage" element={<UsagePage />} />
            </Route>
            <Route element={<RoleOnly role="owner" />}>
              <Route path="channels" element={<ChannelsPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="account" element={<AccountPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}

function PlainLayout() {
  return (
    <>
      <header className="plain-head">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          AI Support Agent
        </Link>
        <ThemeSwitch />
      </header>
      <Outlet />
    </>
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
