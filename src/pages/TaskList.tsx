import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Calendar,
  User,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { StatusBadge, AlgorithmBadge } from '../components/common/StatusBadges';
import { taskApi } from '../api/endpoints';
import { SimulationTask, TaskStatus } from '../../shared/types';

const statusFilters = [
  { value: '', label: '全部' },
  { value: TaskStatus.PENDING_VALIDATION, label: '待校验' },
  { value: TaskStatus.SIMULATING, label: '模拟中' },
  { value: TaskStatus.INVERTING, label: '反演中' },
  { value: TaskStatus.COMPLETED, label: '已完成' },
  { value: TaskStatus.ERROR, label: '异常' },
];

const regionOptions = [
  { value: '', label: '全部地区' },
  { value: 'beijing', label: '北京' },
  { value: 'shanghai', label: '上海' },
  { value: 'guangzhou', label: '广州' },
  { value: 'chengdu', label: '成都' },
  { value: 'xian', label: '西安' },
];

export default function TaskListPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<SimulationTask[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');

  useEffect(() => {
    loadTasks();
  }, [page, statusFilter, regionFilter]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const result = await taskApi.list({
        status: statusFilter as TaskStatus || undefined,
        region: regionFilter || undefined,
        page,
        pageSize,
      });
      setTasks(result.items);
      setTotal(result.total);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <MainLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white font-display mb-1">模拟任务</h1>
            <p className="text-white/50 text-sm">管理和查看所有激光雷达模拟任务</p>
          </div>
          <button
            onClick={() => navigate('/tasks/create')}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            创建任务
          </button>
        </div>

        <div className="glass-card p-4 mb-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="搜索任务名称..."
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-white/50" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field w-36 py-2 text-sm"
                >
                  {statusFilters.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </div>

              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="input-field w-32 py-2 text-sm"
              >
                {regionOptions.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="glass-card overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-2 border-techcyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-white/50 text-sm">加载中...</p>
            </div>
          ) : tasks.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr className="text-left">
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">任务名称</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">地区</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">算法</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">状态</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">进度</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">创建人</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">创建时间</th>
                      <th className="px-5 py-3 text-xs font-medium text-white/50 uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((task) => (
                      <tr
                        key={task.id}
                        onClick={() => navigate(`/tasks/${task.id}`)}
                        className="border-t border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-white">{task.name}</p>
                          <p className="text-xs text-white/40 mt-0.5 truncate max-w-48">
                            {task.description || '无描述'}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-sm text-white/70">
                            <MapPin className="w-3.5 h-3.5 text-white/40" />
                            {task.regionName}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <AlgorithmBadge algorithm={task.algorithm} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={task.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-techcyan-400 to-techcyan-600 rounded-full"
                                style={{ width: `${task.progress}%` }}
                              />
                            </div>
                            <span className="text-xs text-white/50 w-10">{task.progress}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-sm text-white/70">
                            <User className="w-3.5 h-3.5 text-white/40" />
                            {task.creatorName}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-sm text-white/50">
                            <Calendar className="w-3.5 h-3.5 text-white/30" />
                            {new Date(task.createdAt).toLocaleDateString('zh-CN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/tasks/${task.id}`);
                            }}
                            className="text-sm text-techcyan-400 hover:text-techcyan-300"
                          >
                            查看
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-4 border-t border-white/5 flex items-center justify-between">
                <p className="text-sm text-white/50">
                  共 <span className="text-white/80 font-medium">{total}</span> 条记录
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-white/60 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm transition-colors ${
                          page === pageNum
                            ? 'bg-techcyan-500/20 text-techcyan-400'
                            : 'text-white/60 hover:bg-white/10'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages || totalPages === 0}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-white/60 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
                <Search className="w-8 h-8 text-white/20" />
              </div>
              <p className="text-white/50 mb-2">暂无任务</p>
              <p className="text-white/30 text-sm mb-4">点击右上角按钮创建第一个模拟任务</p>
              <button
                onClick={() => navigate('/tasks/create')}
                className="btn-primary text-sm"
              >
                创建任务
              </button>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
