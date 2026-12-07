import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ToastContainer from './components/ToastContainer';
import CompanyProfile from './pages/employer/CompanyProfile';
import EmployerNotifications from './pages/employer/EmployerNotifications';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminCompanies from './pages/admin/AdminCompanies';
import AdminJobs from './pages/admin/AdminJobs';
import AdminApplications from './pages/admin/AdminApplications';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';

import Login from './pages/Login';

import CandidateDashboard from './pages/candidate/CandidateDashboard';
import JobList from './pages/candidate/JobList';
import ApplicationList from './pages/candidate/ApplicationList';
import ResumeManager from './pages/candidate/ResumeManager';
import AiMatching from './pages/candidate/AiMatching';
import Notifications from './pages/candidate/Notifications';

import EmployerDashboard from './pages/employer/EmployerDashboard';
import EmployerJobs from './pages/employer/EmployerJobs';
import EmployerApplications from './pages/employer/EmployerApplications';
import NewJob from './pages/employer/NewJob';
import EditJob from './pages/employer/EditJob';

import './index.css';

function HomeRedirect() {
  const savedUser = JSON.parse(localStorage.getItem('user') || '{}');
  if (savedUser.role === 'admin') return <Navigate to="/admin" replace />;
  if (savedUser.role === 'employer') return <Navigate to="/employer" replace />;
  return <Navigate to="/dashboard" replace />;
}

function AppLayout() {
  const { sidebarCollapsed } = useApp();

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}>
      <Sidebar />
      <div className="main-area">
        <TopBar />
        <main className="page-content">
          <Routes>
            <Route path="/" element={<HomeRedirect />} />

            <Route path="/dashboard" element={<CandidateDashboard />} />
            <Route path="/jobs" element={<JobList />} />
            <Route path="/jobs/:id" element={<div className="card" style={{ padding: 24 }}><h2>Chi tiết công việc (Dành cho ứng viên) - Đang xây dựng</h2></div>} />
            <Route path="/saved-jobs" element={<JobList />} />
            <Route path="/applications" element={<ApplicationList />} />
            <Route path="/resumes" element={<ResumeManager />} />
            <Route path="/resume" element={<ResumeManager />} />
            <Route path="/ai-matches" element={<AiMatching />} />
            <Route path="/notifications" element={<Notifications />} />

            <Route path="/employer" element={<EmployerDashboard />} />
            <Route path="/employer/dashboard" element={<EmployerDashboard />} />
            <Route path="/employer/jobs" element={<EmployerJobs />} />
            <Route path="/employer/jobs/new" element={<NewJob />} />
            <Route path="/employer/jobs/edit/:id" element={<EditJob />} />
            <Route path="/employer/applications" element={<EmployerApplications />} />
            <Route path="/employer/notifications" element={<EmployerNotifications />} />
            <Route path="/employer/company" element={<CompanyProfile />} />

            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/companies" element={<AdminCompanies />} />
            <Route path="/admin/jobs" element={<AdminJobs />} />
            <Route path="/admin/applications" element={<AdminApplications />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/settings" element={<AdminSettings />} />

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/*" element={<AppLayout />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
