import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/components/auth/require-auth'
import { AppShell } from '@/components/layout/app-shell'
import { AuthLayout } from '@/components/layout/auth-layout'
import { BoardPage } from '@/pages/BoardPage'
import { HomePage } from '@/pages/HomePage'
import { InvitePage } from '@/pages/InvitePage'
import { MembersPage } from '@/pages/MembersPage'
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
      <Routes>
        <Route path='/' element={<HomePage />} />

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
        <Route path='*' element={<Navigate to='/' replace />} />
      </Routes>
    </BrowserRouter>
  )
}
