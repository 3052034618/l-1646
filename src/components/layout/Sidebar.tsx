import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  FileCheck,
  Activity,
  Database,
  BarChart3,
  Lightbulb,
  LogOut,
  Radar,
} from 'lucide-react';
import { useAuthStore } from '../../store';

const navItems = [
  { to: '/dashboard', label: '工作台', icon: LayoutDashboard },
  { to: '/tasks', label: '模拟任务', icon: ListTodo },
  { to: '/approval', label: '审批中心', icon: FileCheck },
  { to: '/monitor', label: '数据监控', icon: Activity },
  { to: '/monitor/database', label: '成分数据库', icon: Database },
  { to: '/system/dashboard', label: '系统看板', icon: BarChart3 },
  { to: '/recommendations', label: '智能推荐', icon: Lightbulb },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-screen w-64 bg-deepspace-600 border-r border-white/10 flex flex-col">
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-techcyan-400 to-techcyan-600 flex items-center justify-center shadow-glow-cyan">
            <Radar className="w-6 h-6 text-deepspace-900" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white font-display">LidarSim</h1>
            <p className="text-xs text-white/50">激光雷达反演平台</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="text-sm font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-techcyan-500/20 flex items-center justify-center">
            <span className="text-techcyan-400 font-semibold text-sm">
              {user?.name?.charAt(0) || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-white/50 truncate">
              {user?.role === 'lidar_scientist' && '激光雷达科学家'}
              {user?.role === 'data_processor' && '数据处理员'}
              {user?.role === 'project_manager' && '项目负责人'}
              {user?.role === 'chief_scientist' && '首席科学家'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          退出登录
        </button>
      </div>
    </div>
  );
}
