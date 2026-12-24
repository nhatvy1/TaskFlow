import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/components/auth/require-auth'
import { AppShell } from '@/components/layout/app-shell'
import { AuthLayout } from '@/components/layout/auth-layout'
import { MarketingLayout } from '@/components/layout/marketing-layout'
import { ErrorBoundary } from '@/components/system/error-boundary'
import { BoardPage } from '@/pages/BoardPage'
import { AccountPage } from '@/pages/AccountPage'
import { HomePage } from '@/pages/HomePage'
import { InvitePage } from '@/pages/InvitePage'
import { MembersPage } from '@/pages/MembersPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { TemplateDetailPage } from '@/pages/TemplateDetailPage'
import { TemplatesPage } from '@/pages/TemplatesPage'
import { WorkspacePage } from '@/pages/WorkspacePage'
import { WorkspaceSettingsPage } from '@/pages/WorkspaceSettingsPage'
import { WorkspacesPage } from '@/pages/WorkspacesPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage'

export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route element={<MarketingLayout />}>
            <Route path='/' element={<HomePage />} />
            <Route path='/templates' element={<TemplatesPage />} />
            <Route path='/templates/:slug' element={<TemplateDetailPage />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path='/login' element={<LoginPage />} />
            <Route path='/register' element={<RegisterPage />} />
            <Route path='/verify-email' element={<VerifyEmailPage />} />
            <Route path='/forgot-password' element={<ForgotPasswordPage />} />
            <Route path='/reset-password' element={<ResetPasswordPage />} />
            <Route path='/invite/:token' element={<InvitePage />} />
          </Route>

          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route path='/workspaces' element={<WorkspacesPage />} />
            <Route path='/workspace/:slug' element={<WorkspacePage />} />
            <Route
              path='/workspace/:slug/members'
              element={<MembersPage />}
            />
            <Route
              path='/workspace/:slug/settings'
              element={<WorkspaceSettingsPage />}
            />
            <Route path='/settings/profile' element={<ProfilePage />} />
            <Route path='/settings/account' element={<AccountPage />} />
            <Route path='/notifications' element={<NotificationsPage />} />
          </Route>

          <Route
            path='/boards'
            element={
              <RequireAuth>
                <Navigate to='/workspaces' replace />
              </RequireAuth>
            }
          />
          <Route
            path='/boards/:boardId'
            element={
              <RequireAuth>
                <BoardPage />
              </RequireAuth>
            }
          />
          <Route path='*' element={<NotFoundPage />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  )
}
