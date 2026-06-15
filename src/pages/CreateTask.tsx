import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  FileText,
  Settings,
  Cpu,
  Check,
  Lightbulb,
  Info,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { AlgorithmBadge } from '../components/common/StatusBadges';
import { taskApi, recommendationApi } from '../api/endpoints';
import { InversionAlgorithm, LaserParams } from '../../shared/types';

const steps = [
  { id: 1, label: '基础信息', icon: FileText },
  { id: 2, label: '廓线数据', icon: Upload },
  { id: 3, label: '激光参数', icon: Settings },
  { id: 4, label: '反演算法', icon: Cpu },
];

const regions = [
  { code: 'beijing', name: '北京' },
  { code: 'shanghai', name: '上海' },
  { code: 'guangzhou', name: '广州' },
  { code: 'chengdu', name: '成都' },
  { code: 'xian', name: '西安' },
];

const algorithms = [
  { value: InversionAlgorithm.FERNALD, label: 'Fernald法', desc: '经典前向积分法，适用于高信噪比数据，计算速度快' },
  { value: InversionAlgorithm.KLETT, label: 'Klett法', desc: '稳定的反演方法，对中等质量数据表现良好' },
  { value: InversionAlgorithm.OPTIMAL_ESTIMATION, label: '最优估计法', desc: '基于统计反演，引入先验约束，适合低信噪比' },
];

export default function CreateTaskPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [showRecommendation, setShowRecommendation] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    regionCode: 'beijing',
    description: '',
    useDefaultProfile: true,
    profileType: 'urban' as 'urban' | 'rural' | 'marine',
    wavelength: 532,
    pulseEnergy: 100,
    telescopeDiameter: 200,
    verticalResolution: 30,
    algorithm: InversionAlgorithm.FERNALD,
    lidarRatio: 50,
    smoothingWindow: 5,
  });

  const [recommendation, setRecommendation] = useState<any>(null);

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getRecommendation = async () => {
    setShowRecommendation(true);
    try {
      const laserParams: LaserParams = {
        wavelength: formData.wavelength,
        pulseEnergy: formData.pulseEnergy,
        telescopeDiameter: formData.telescopeDiameter,
        verticalResolution: formData.verticalResolution,
      };
      const result = await recommendationApi.get(laserParams, formData.regionCode);
      setRecommendation(result);
    } catch (error) {
      console.error('Failed to get recommendations:', error);
    }
  };

  const applyRecommendation = () => {
    if (recommendation) {
      setFormData(prev => ({
        ...prev,
        smoothingWindow: recommendation.smoothingWindow,
        lidarRatio: recommendation.constraints.lidarRatio,
      }));
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const result = await taskApi.create({
        name: formData.name,
        regionCode: formData.regionCode,
        description: formData.description,
        laserParams: {
          wavelength: formData.wavelength,
          pulseEnergy: formData.pulseEnergy,
          telescopeDiameter: formData.telescopeDiameter,
          verticalResolution: formData.verticalResolution,
        },
        algorithm: formData.algorithm,
      });
      navigate(`/tasks/${result.taskId}`);
    } catch (error: any) {
      alert(error.response?.data?.error || '创建任务失败');
    } finally {
      setSubmitting(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.name.trim().length > 0;
      case 2:
        return true;
      case 3:
        return formData.wavelength > 0 && formData.pulseEnergy > 0 &&
               formData.telescopeDiameter > 0 && formData.verticalResolution > 0;
      default:
        return true;
    }
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center gap-2 text-white/60 hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回任务列表
          </button>
          <h1 className="text-2xl font-bold text-white font-display mb-1">创建模拟任务</h1>
          <p className="text-white/50 text-sm">配置参数，开始激光雷达回波信号模拟与反演</p>
        </div>

        <div className="glass-card p-6 mb-6">
          <div className="flex items-center justify-between max-w-3xl mx-auto">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                    currentStep > step.id
                      ? 'bg-success-500 text-white'
                      : currentStep === step.id
                        ? 'bg-techcyan-500 text-deepspace-900 shadow-glow-cyan'
                        : 'bg-white/10 text-white/40'
                  }`}>
                    {currentStep > step.id ? <Check className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}
                  </div>
                  <p className={`text-xs mt-2 font-medium ${
                    currentStep >= step.id ? 'text-white' : 'text-white/40'
                  }`}>
                    {step.label}
                  </p>
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-4 mb-6 ${
                    currentStep > step.id ? 'bg-techcyan-500' : 'bg-white/10'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          {currentStep === 1 && (
            <div className="max-w-2xl mx-auto">
              <h3 className="text-lg font-semibold text-white mb-6">基础信息</h3>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    任务名称 <span className="text-danger-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="请输入任务名称"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    模拟地区 <span className="text-danger-400">*</span>
                  </label>
                  <select
                    value={formData.regionCode}
                    onChange={(e) => updateField('regionCode', e.target.value)}
                    className="input-field"
                  >
                    {regions.map(r => (
                      <option key={r.code} value={r.code}>{r.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    任务描述
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="请输入任务描述（选填）"
                    rows={3}
                    className="input-field resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="max-w-2xl mx-auto">
              <h3 className="text-lg font-semibold text-white mb-6">廓线数据</h3>

              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      checked={formData.useDefaultProfile}
                      onChange={() => updateField('useDefaultProfile', true)}
                      className="mt-1 text-techcyan-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-white">使用标准廓线模型</p>
                      <p className="text-xs text-white/50 mt-1">
                        系统内置典型大气廓线，适用于快速模拟和验证
                      </p>
                    </div>
                  </label>
                </div>

                {formData.useDefaultProfile && (
                  <div className="ml-7 pl-4 border-l-2 border-white/10 space-y-3">
                    <p className="text-sm text-white/70">选择大气类型：</p>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: 'urban', label: '城市型', desc: '污染较重' },
                        { value: 'rural', label: '乡村型', desc: '中等清洁' },
                        { value: 'marine', label: '海洋型', desc: '清洁背景' },
                      ].map(type => (
                        <button
                          key={type.value}
                          onClick={() => updateField('profileType', type.value)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            formData.profileType === type.value
                              ? 'border-techcyan-500 bg-techcyan-500/10'
                              : 'border-white/10 hover:border-white/20 bg-white/5'
                          }`}
                        >
                          <p className="text-sm font-medium text-white">{type.label}</p>
                          <p className="text-xs text-white/50 mt-1">{type.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      checked={!formData.useDefaultProfile}
                      onChange={() => updateField('useDefaultProfile', false)}
                      className="mt-1 text-techcyan-500"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">上传自定义廓线</p>
                      <p className="text-xs text-white/50 mt-1">
                        上传大气分子和气溶胶垂直廓线数据文件
                      </p>
                    </div>
                  </label>

                  {!formData.useDefaultProfile && (
                    <div className="mt-4 space-y-3">
                      <div className="p-4 border-2 border-dashed border-white/20 rounded-lg text-center hover:border-techcyan-500/50 transition-colors cursor-pointer">
                        <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
                        <p className="text-sm text-white/60">大气分子廓线</p>
                        <p className="text-xs text-white/30 mt-1">支持 .txt, .csv 格式</p>
                      </div>
                      <div className="p-4 border-2 border-dashed border-white/20 rounded-lg text-center hover:border-techcyan-500/50 transition-colors cursor-pointer">
                        <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
                        <p className="text-sm text-white/60">气溶胶廓线</p>
                        <p className="text-xs text-white/30 mt-1">支持 .txt, .csv 格式</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="max-w-2xl mx-auto">
              <h3 className="text-lg font-semibold text-white mb-6">激光器参数</h3>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    波长 (nm)
                  </label>
                  <input
                    type="number"
                    value={formData.wavelength}
                    onChange={(e) => updateField('wavelength', Number(e.target.value))}
                    className="input-field"
                    min="200"
                    max="2000"
                  />
                  <p className="text-xs text-white/40 mt-1">范围：200-2000 nm</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    脉冲能量 (mJ)
                  </label>
                  <input
                    type="number"
                    value={formData.pulseEnergy}
                    onChange={(e) => updateField('pulseEnergy', Number(e.target.value))}
                    className="input-field"
                    min="1"
                    max="1000"
                  />
                  <p className="text-xs text-white/40 mt-1">范围：1-1000 mJ</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    望远镜口径 (mm)
                  </label>
                  <input
                    type="number"
                    value={formData.telescopeDiameter}
                    onChange={(e) => updateField('telescopeDiameter', Number(e.target.value))}
                    className="input-field"
                    min="50"
                    max="1000"
                  />
                  <p className="text-xs text-white/40 mt-1">范围：50-1000 mm</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    垂直分辨率 (m)
                  </label>
                  <input
                    type="number"
                    value={formData.verticalResolution}
                    onChange={(e) => updateField('verticalResolution', Number(e.target.value))}
                    className="input-field"
                    min="5"
                    max="500"
                  />
                  <p className="text-xs text-white/40 mt-1">范围：5-500 m</p>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-xl bg-techcyan-500/5 border border-techcyan-500/20">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-techcyan-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-techcyan-400 mb-1">物理范围校验</p>
                    <p className="text-xs text-white/50">
                      系统将自动校验所有参数的物理合理性，超出合理范围的参数将触发警告
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">反演算法</h3>
                <button
                  onClick={getRecommendation}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-techcyan-400 bg-techcyan-500/10 rounded-lg hover:bg-techcyan-500/20 transition-colors"
                >
                  <Lightbulb className="w-4 h-4" />
                  智能推荐
                </button>
              </div>

              {showRecommendation && recommendation && (
                <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-techcyan-500/10 to-blue-500/10 border border-techcyan-500/30">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-techcyan-400" />
                      <p className="text-sm font-medium text-white">智能推荐配置</p>
                    </div>
                    <button
                      onClick={applyRecommendation}
                      className="text-xs text-techcyan-400 hover:text-techcyan-300"
                    >
                      应用推荐
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-white/50 text-xs mb-1">推荐平滑窗口</p>
                      <p className="text-techcyan-400 font-mono font-semibold">{recommendation.smoothingWindow} 点</p>
                    </div>
                    <div>
                      <p className="text-white/50 text-xs mb-1">推荐激光雷达比</p>
                      <p className="text-techcyan-400 font-mono font-semibold">{recommendation.constraints.lidarRatio} sr</p>
                    </div>
                    <div>
                      <p className="text-white/50 text-xs mb-1">相似历史案例</p>
                      <p className="text-techcyan-400 font-mono font-semibold">{recommendation.similarCases.length} 个</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3 mb-6">
                {algorithms.map((algo) => (
                  <label
                    key={algo.value}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      formData.algorithm === algo.value
                        ? 'border-techcyan-500 bg-techcyan-500/10'
                        : 'border-white/10 hover:border-white/20 bg-white/5'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="algorithm"
                        checked={formData.algorithm === algo.value}
                        onChange={() => updateField('algorithm', algo.value)}
                        className="mt-1 text-techcyan-500"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-medium text-white">{algo.label}</p>
                          <AlgorithmBadge algorithm={algo.value} />
                        </div>
                        <p className="text-xs text-white/50">{algo.desc}</p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    激光雷达比 (sr)
                  </label>
                  <input
                    type="number"
                    value={formData.lidarRatio}
                    onChange={(e) => updateField('lidarRatio', Number(e.target.value))}
                    className="input-field"
                    min="10"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    平滑窗口 (点)
                  </label>
                  <input
                    type="number"
                    value={formData.smoothingWindow}
                    onChange={(e) => updateField('smoothingWindow', Number(e.target.value))}
                    className="input-field"
                    min="1"
                    max="25"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
            <button
              onClick={() => setCurrentStep(s => Math.max(1, s - 1))}
              disabled={currentStep === 1}
              className="btn-secondary disabled:opacity-30 disabled:cursor-not-allowed"
            >
              上一步
            </button>

            {currentStep < 4 ? (
              <button
                onClick={() => setCurrentStep(s => s + 1)}
                disabled={!canProceed()}
                className="btn-primary disabled:opacity-30 disabled:cursor-not-allowed"
              >
                下一步
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-deepspace-900 border-t-transparent rounded-full animate-spin" />
                    创建中...
                  </>
                ) : (
                  '创建模拟任务'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
