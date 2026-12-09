/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { RoundProvider, useRound } from './context/RoundContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthLayout } from './layouts/AuthLayout';
import { GroupAdminLayout } from './layouts/GroupAdminLayout';
import { MemberLayout } from './layouts/MemberLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { SuperAdminLayout } from './layouts/SuperAdminLayout';

// 1. Espace Public (pages exclusives)
import { PublicAboutPage } from './pages/public/PublicAboutPage';
import { PublicContactPage } from './pages/public/PublicContactPage';
import { PublicHomePage } from './pages/public/PublicHomePage';

// 2. Espace Membre (pages exclusives)
import { MemberActivityPage } from './pages/member/MemberActivityPage';
import { MemberCagnottesPage } from './pages/member/MemberCagnottesPage';
import { MemberDashboardPage } from './pages/member/MemberDashboardPage';
import { MemberGroupDetailPage } from './pages/member/MemberGroupDetailPage';
import { MemberGroupsPage } from './pages/member/MemberGroupsPage';
import { MemberNotificationsPage } from './pages/member/MemberNotificationsPage';
import { MemberProfilePage } from './pages/member/MemberProfilePage';

// 3. Espace Administrateur de Groupe (pages exclusives)
import { GroupAdminDetailPage } from './pages/group-admin/GroupAdminDetailPage';
import { GroupAdminGroupsPage } from './pages/group-admin/GroupAdminGroupsPage';
import { GroupAdminSheetsPage } from './pages/group-admin/GroupAdminSheetsPage';
import { GroupAdminWithdrawalsPage } from './pages/group-admin/GroupAdminWithdrawalsPage';

// 4. Espace Super Administrateur (pages exclusives)
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminGroupsPage } from './pages/admin/AdminGroupsPage';
import { AdminModerationPage } from './pages/admin/AdminModerationPage';
import { AdminSupportPage } from './pages/admin/AdminSupportPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminWithdrawalsPage } from './pages/admin/AdminWithdrawalsPage';

// 5. Pages Auth & Système
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { JoinGroupPage } from './pages/auth/JoinGroupPage';
import { LoginPage } from './pages/auth/LoginPage';
import { NotFoundPage } from './pages/auth/NotFoundPage';
import { PaymentCallbackPage } from './pages/auth/PaymentCallbackPage';
import { RegisterPage } from './pages/auth/RegisterPage';

import { ContributionSheet } from './types/round';

function RoundRoutes() {
  const { currentUser, isSuperAdmin, authReady } = useRound();
  const [activePaymentSheet, setActivePaymentSheet] =
    useState<ContributionSheet | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#f2f3f5] dark:bg-[#111113] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#202020]/15 border-t-[#202020] dark:border-white/15 dark:border-t-[#c9f158] animate-spin" />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate
            to={!currentUser ? '/public' : isSuperAdmin ? '/admin' : '/member'}
            replace
          />
        }
      />

      {/* 1. ESPACE PUBLIC — src/pages/public/* */}
      <Route
        element={
          <PublicLayout
            activePaymentSheet={activePaymentSheet}
            onClosePaymentSheet={() => setActivePaymentSheet(null)}
          />
        }
      >
        <Route
          path="/public"
          element={
            <PublicHomePage onContribute={(s) => setActivePaymentSheet(s)} />
          }
        />
        <Route path="/about" element={<PublicAboutPage />} />
        <Route path="/contact" element={<PublicContactPage />} />
      </Route>

      {/* 2. ESPACE MEMBRE — src/pages/member/* */}
      <Route
        element={
          <MemberLayout
            activePaymentSheet={activePaymentSheet}
            onClosePaymentSheet={() => setActivePaymentSheet(null)}
          />
        }
      >
        <Route
          path="/member"
          element={
            <MemberDashboardPage
              onContribute={(s) => setActivePaymentSheet(s)}
            />
          }
        />
        <Route path="/member/groups" element={<MemberGroupsPage />} />
        <Route
          path="/member/groups/:groupId"
          element={
            <MemberGroupDetailPage
              onContribute={(s) => setActivePaymentSheet(s)}
            />
          }
        />
        <Route
          path="/member/cagnottes"
          element={
            <MemberCagnottesPage
              onContribute={(s) => setActivePaymentSheet(s)}
            />
          }
        />
        <Route path="/member/activity" element={<MemberActivityPage />} />
        <Route
          path="/member/notifications"
          element={<MemberNotificationsPage />}
        />
        <Route path="/member/profile" element={<MemberProfilePage />} />
      </Route>

      {/* 3. ESPACE ADMINISTRATEUR DE GROUPE — src/pages/group-admin/* */}
      <Route
        element={
          <GroupAdminLayout
            activePaymentSheet={activePaymentSheet}
            onClosePaymentSheet={() => setActivePaymentSheet(null)}
          />
        }
      >
        <Route path="/group-admin" element={<GroupAdminGroupsPage />} />
        <Route
          path="/group-admin/groups/:groupId"
          element={<GroupAdminDetailPage />}
        />
        <Route path="/group-admin/sheets" element={<GroupAdminSheetsPage />} />
        <Route
          path="/group-admin/withdrawals"
          element={<GroupAdminWithdrawalsPage />}
        />
      </Route>

      {/* 4. ESPACE SUPER ADMINISTRATEUR — src/pages/admin/* */}
      <Route
        element={
          <SuperAdminLayout
            activePaymentSheet={activePaymentSheet}
            onClosePaymentSheet={() => setActivePaymentSheet(null)}
          />
        }
      >
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/groups" element={<AdminGroupsPage />} />
        <Route path="/admin/moderation" element={<AdminModerationPage />} />
        <Route path="/admin/withdrawals" element={<AdminWithdrawalsPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/support" element={<AdminSupportPage />} />
        <Route path="/admin/support/about" element={<AdminSupportPage />} />
      </Route>

      {/* Redirections de compatibilité anciennes routes */}
      <Route path="/manager" element={<Navigate to="/group-admin" replace />} />
      <Route
        path="/cagnottes"
        element={<Navigate to="/member/cagnottes" replace />}
      />
      <Route
        path="/admin/settings"
        element={<Navigate to="/admin/support" replace />}
      />
      <Route
        path="/admin/settings/contact"
        element={<Navigate to="/admin/support" replace />}
      />
      <Route
        path="/admin/settings/about"
        element={<Navigate to="/admin/support/about" replace />}
      />

      {/* 5. PAGES AUTH & SYSTÈME — src/pages/auth/* */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/join/:inviteCode" element={<JoinGroupPage />} />
        <Route path="/payment/callback" element={<PaymentCallbackPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <RoundProvider>
          <RoundRoutes />
        </RoundProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
