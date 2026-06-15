import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useAuthStore } from "./store";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import TaskList from "@/pages/TaskList";
import CreateTask from "@/pages/CreateTask";
import TaskDetail from "@/pages/TaskDetail";
import Approval from "@/pages/Approval";
import Monitor from "@/pages/Monitor";
import Recommendations from "@/pages/Recommendations";
import SystemDashboard from "@/pages/SystemDashboard";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, verify } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !isAuthenticated) {
      verify();
    }
  }, [verify, isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-deepspace-500 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-techcyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-white/50 text-sm">加载中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Navigate to="/dashboard" replace />
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />

        <Route path="/tasks" element={
          <ProtectedRoute>
            <TaskList />
          </ProtectedRoute>
        } />

        <Route path="/tasks/create" element={
          <ProtectedRoute>
            <CreateTask />
          </ProtectedRoute>
        } />

        <Route path="/tasks/:id" element={
          <ProtectedRoute>
            <TaskDetail />
          </ProtectedRoute>
        } />

        <Route path="/approval" element={
          <ProtectedRoute>
            <Approval />
          </ProtectedRoute>
        } />

        <Route path="/monitor" element={
          <ProtectedRoute>
            <Monitor />
          </ProtectedRoute>
        } />

        <Route path="/monitor/database" element={
          <ProtectedRoute>
            <Monitor />
          </ProtectedRoute>
        } />

        <Route path="/monitor/regions" element={
          <ProtectedRoute>
            <Monitor />
          </ProtectedRoute>
        } />

        <Route path="/system/dashboard" element={
          <ProtectedRoute>
            <SystemDashboard />
          </ProtectedRoute>
        } />

        <Route path="/recommendations" element={
          <ProtectedRoute>
            <Recommendations />
          </ProtectedRoute>
        } />

        <Route path="*" element={
          <ProtectedRoute>
            <Navigate to="/dashboard" replace />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}
