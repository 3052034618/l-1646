import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Radar, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store';

export default function LoginPage() {
  const [username, setUsername] = useState('scientist1');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { login, isLoading, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      const from = (location.state as any)?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await login(username, password);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error || '登录失败，请检查用户名和密码');
    }
  };

  return (
    <div className="min-h-screen bg-deepspace-500 flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-30" />

      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-techcyan-500/10 rounded-full blur-3xl animate-pulse-glow" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '1s' }} />

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="glass-card p-8 shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-techcyan-400 to-techcyan-600 flex items-center justify-center shadow-glow-cyan-lg">
              <Radar className="w-9 h-9 text-deepspace-900" />
            </div>
            <h1 className="text-2xl font-bold text-white font-display mb-1">
              激光雷达反演平台
            </h1>
            <p className="text-white/50 text-sm">
              Lidar Echo Simulation & Inversion System
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="请输入用户名"
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                密码
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-12"
                  placeholder="请输入密码"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-danger-500/10 border border-danger-500/30 text-danger-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary py-3 text-base flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  登录中...
                </>
              ) : (
                '登 录'
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-xs text-white/40 text-center mb-3">演示账号</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded bg-white/5">
                <p className="text-white/60">科学家</p>
                <p className="text-techcyan-400 font-mono">scientist1</p>
              </div>
              <div className="p-2 rounded bg-white/5">
                <p className="text-white/60">处理员</p>
                <p className="text-techcyan-400 font-mono">processor1</p>
              </div>
              <div className="p-2 rounded bg-white/5">
                <p className="text-white/60">负责人</p>
                <p className="text-techcyan-400 font-mono">manager1</p>
              </div>
              <div className="p-2 rounded bg-white/5">
                <p className="text-white/60">首席</p>
                <p className="text-techcyan-400 font-mono">chief1</p>
              </div>
            </div>
            <p className="text-xs text-white/30 text-center mt-3">密码均为：123456</p>
          </div>
        </div>

        <p className="text-center text-white/30 text-xs mt-6">
          © 2024 高精度激光雷达大气回波信号模拟与气溶胶参数智能反演平台
        </p>
      </div>
    </div>
  );
}
