import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import theme from "./theme/theme.js";

// Contexts
import { AuthProvider } from "./context/AuthContext.jsx";
import { NotificationProvider } from "./context/NotificationContext.jsx";

// Route Guard & Layout
import ProtectedRoute from "./components/common/ProtectedRoute.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";

// Pages
import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import DashboardPage from "./pages/dashboard/DashboardPage.jsx";
import AdminDashboard from "./pages/dashboard/AdminDashboard.jsx";
import TrainerDashboard from "./pages/dashboard/TrainerDashboard.jsx";
import MentorDashboard from "./pages/dashboard/MentorDashboard.jsx";
import StudentDashboard from "./pages/dashboard/StudentDashboard.jsx";
import TasksPage from "./pages/tasks/TasksPage.jsx";
import AIStudioPage from "./pages/ai/AIStudioPage.jsx";
import ProfilePage from "./pages/profile/ProfilePage.jsx";
import AdminPanelPage from "./pages/admin/AdminPanelPage.jsx";

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Authentication Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Protected Application Routes wrapped with Layout */}
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="admin/dashboard" element={<AdminDashboard />} />
                <Route path="trainer/dashboard" element={<TrainerDashboard />} />
                <Route path="mentor/dashboard" element={<MentorDashboard />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="admin" element={<AdminPanelPage />} />
                <Route path="ai" element={<AIStudioPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Fallback Catch-all Route */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
