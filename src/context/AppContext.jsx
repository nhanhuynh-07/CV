import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [currentRole, setCurrentRole] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user') || '{}');
      return savedUser.role || 'candidate';
    } catch {
      return 'candidate';
    }
  });

  const [jobs, setJobs] = useState([]);

  const [applications, setApplications] = useState([]);

  const [notifications, setNotifications] = useState([]);

  const [savedJobs, setSavedJobs] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const totalApplicationsCount = applications.length;
  const unreadNotificationsCount = notifications.filter(n => !n.is_read).length;

  const toggleSidebar = () => setSidebarCollapsed(prev => !prev);

  const toggleSaveJob = (jobId) => {
    setSavedJobs(prev =>
      prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]
    );
  };

  const addToast = (message, type = 'default') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const deleteJob = (jobId) => {
    setJobs(prev => prev.filter(j => j.id !== jobId));
    addToast('Đã xóa tin tuyển dụng thành công', 'success');
  };

  const markNotificationAsRead = (id) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  return (
    <AppContext.Provider
      value={{
        currentRole,
        setCurrentRole,
        jobs,
        setJobs,
        deleteJob,
        applications,
        setApplications,
        totalApplicationsCount,
        notifications,
        setNotifications,
        unreadNotificationsCount,
        markNotificationAsRead,
        savedJobs,
        toggleSaveJob,
        toasts,
        addToast,
        sidebarCollapsed,
        toggleSidebar,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
