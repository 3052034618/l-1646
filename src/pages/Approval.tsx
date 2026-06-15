import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileCheck,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Search,
  Filter,
  MapPin,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { ApprovalBadge } from '../components/common/StatusBadges';
import { approvalApi } from '../api/endpoints';
import { ApprovalRecord, ApprovalStatus } from '../../shared/types';

type TabType = 'pending' | 'approved' | 'rejected' | 'all';

export default function ApprovalPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApproval, setSelectedApproval] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    loadApprovals();
  }, [activeTab]);

  const loadApprovals = async () => {
    setLoading(true);
    try {
      let data: any[];
      if (activeTab === 'pending') {
        data = await approvalApi.pending();
      } else {
        data = await approvalApi.mine();
        if (activeTab !== 'all') {
          data = data.filter((a: any) => a.status === activeTab);
        }
      }
      setApprovals(data);
    } catch (error) {
      console.error('Failed to load approvals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approvalApi.process(id, ApprovalStatus.APPROVED, '数据验证通过，反演结果合理');
      loadApprovals();
    } catch (error) {
      console.error('Approval failed:', error);
    }
  };

  const handleReject = async () => {
    if (!selectedApproval) return;
    try {
      await approvalApi.process(selectedApproval, ApprovalStatus.REJECTED, rejectReason);
      setShowRejectModal(false);
      setSelectedApproval(null);
      setRejectReason('');
      loadApprovals();
    } catch (error) {
      console.error('Rejection failed:', error);
    }
  };

  const tabs = [
    { key: 'pending' as TabType, label: '待我审批', count: approvals.filter(a => a.status === 'pending').length },
    { key: 'approved' as TabType, label: '已通过', count: 0 },
    { key: 'rejected' as TabType, label: '已驳回', count: 0 },
    { key: 'all' as TabType, label: '全部', count: 0 },
  ];

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white font-display mb-1">审批中心</h1>
          <p className="text-white/50 text-sm">处理模拟任务的审批申请，验证数据质量与物理合理性</p>
        </div>

        <div className="glass-card mb-4">
          <div className="flex border-b border-white/10">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-techcyan-500 text-techcyan-400'
                    : 'border-transparent text-white/60 hover:text-white/80'
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-techcyan-500/20 text-techcyan-400">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card p-4 mb-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  placeholder="搜索任务名称..."
                  className="input-field pl-10 py-2 text-sm"
                />
              </div>
            </div>
            <select className="input-field w-36 py-2 text-sm">
              <option value="">全部级别</option>
              <option value="1">第一级（处理员）</option>
              <option value="2">第二级（负责人）</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="glass-card p-12 text-center">
            <div className="w-8 h-8 border-2 border-techcyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-white/50 text-sm">加载中...</p>
          </div>
        ) : approvals.length > 0 ? (
          <div className="space-y-3">
            {approvals.map((approval) => (
              <div
                key={approval.id}
                className="glass-card p-5 hover:shadow-glow-cyan transition-all cursor-pointer"
                onClick={() => navigate(`/tasks/${approval.taskId}`)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-base font-medium text-white">{approval.taskName || '模拟任务'}</h3>
                      <ApprovalBadge status={approval.status} />
                      <span className="text-xs text-white/40 px-2 py-0.5 rounded bg-white/5">
                        第{approval.level}级
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-white/50 mb-3">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {approval.regionCode || '-'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(approval.createdAt).toLocaleString('zh-CN')}
                      </span>
                      {approval.approverName && (
                        <span>审批人：{approval.approverName}</span>
                      )}
                    </div>
                    {approval.comments && (
                      <div className="p-3 rounded-lg bg-white/5">
                        <p className="text-xs text-white/40 mb-1">审批意见</p>
                        <p className="text-sm text-white/70">{approval.comments}</p>
                      </div>
                    )}
                  </div>

                  {approval.status === 'pending' && (
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApprove(approval.id);
                        }}
                        className="px-4 py-2 bg-success-500/20 text-success-400 text-sm font-medium rounded-lg hover:bg-success-500/30 transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        通过
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedApproval(approval.id);
                          setShowRejectModal(true);
                        }}
                        className="px-4 py-2 bg-danger-500/20 text-danger-400 text-sm font-medium rounded-lg hover:bg-danger-500/30 transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        驳回
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
              <FileCheck className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/50 mb-2">暂无{activeTab === 'pending' ? '待审批' : ''}记录</p>
            <p className="text-white/30 text-sm">
              {activeTab === 'pending' ? '所有任务都已处理完毕' : '请等待任务提交审批'}
            </p>
          </div>
        )}
      </div>

      {showRejectModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-card p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">驳回审批</h3>
            <p className="text-sm text-white/50 mb-4">请填写驳回原因，方便任务创建者了解问题所在</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="请输入驳回原因..."
              rows={4}
              className="input-field resize-none mb-4"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedApproval(null);
                  setRejectReason('');
                }}
                className="btn-secondary"
              >
                取消
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectReason.trim()}
                className="btn-danger disabled:opacity-30"
              >
                确认驳回
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
