## 1. 架构设计

系统采用前后端分离架构，前端负责交互与可视化展示，后端负责物理计算引擎、任务调度、业务逻辑与数据持久化。计算密集型任务通过任务队列异步处理，确保系统响应性能。

```mermaid
graph TB
    subgraph "前端层 (Frontend)"
        A["React 18 + TypeScript"]
        B["状态管理 (Zustand)"]
        C["数据可视化 (ECharts)"]
        D["UI组件库 (Tailwind CSS)"]
        E["路由管理 (React Router)"]
    end

    subgraph "网关层 (Gateway)"
        F["RESTful API"]
        G["WebSocket (实时推送)"]
    end

    subgraph "后端服务层 (Backend)"
        H["Express 4 + TypeScript"]
        I["任务调度引擎"]
        J["物理计算引擎"]
        K["反演算法引擎"]
        L["智能推荐引擎"]
        M["审批工作流引擎"]
        N["预警通知服务"]
        O["报告生成服务"]
    end

    subgraph "数据层 (Data)"
        P["SQLite 数据库"]
        Q["文件存储 (模拟结果/报告)"]
        R["缓存 (任务状态/计算中间结果)"]
    end

    A --> F
    A --> G
    F --> H
    G --> H
    H --> I
    H --> M
    H --> N
    H --> O
    I --> J
    I --> K
    I --> L
    J --> P
    K --> P
    L --> P
    M --> P
    O --> Q
    H --> R
```

## 2. 技术描述

### 2.1 前端技术栈
- **框架**: React 18 + TypeScript
- **构建工具**: Vite
- **状态管理**: Zustand
- **路由**: React Router v6
- **样式**: Tailwind CSS 3
- **图表库**: ECharts 5
- **图标**: Lucide React
- **HTTP客户端**: Axios
- **WebSocket**: 原生 WebSocket API

### 2.2 后端技术栈
- **框架**: Express 4 + TypeScript
- **运行时**: Node.js
- **数据库**: SQLite (开发阶段) / PostgreSQL (生产阶段)
- **ORM**: Prisma
- **任务队列**: Bull (基于Redis)
- **PDF生成**: Puppeteer / jsPDF
- **文件上传**: Multer

### 2.3 物理计算引擎
- **激光雷达方程**: 单次散射 + 多次散射耦合模型
- **反演算法**: Fernald法、Klett法、最优估计法
- **数值计算**: 自定义数值积分与微分求解器

## 3. 路由定义

| 路由路径 | 页面/用途 | 权限角色 |
|----------|-----------|----------|
| `/login` | 登录页 | 公开 |
| `/dashboard` | 工作台首页 | 全部已登录用户 |
| `/tasks` | 任务列表 | 全部已登录用户 |
| `/tasks/create` | 创建任务 | 激光雷达科学家 |
| `/tasks/:id` | 任务详情 | 全部已登录用户 |
| `/tasks/:id/report` | 报告预览 | 全部已登录用户 |
| `/approval` | 审批中心 | 数据处理员、项目负责人 |
| `/approval/:id` | 审批详情 | 数据处理员、项目负责人 |
| `/monitor` | 数据监控 | 首席科学家、项目负责人 |
| `/monitor/regions` | 地区异常监控 | 首席科学家 |
| `/monitor/database` | 大气成分数据库 | 全部已登录用户 |
| `/system/dashboard` | 系统看板 | 首席科学家、管理员 |
| `/recommendations` | 智能推荐 | 激光雷达科学家 |

## 4. API 定义

### 4.1 类型定义

```typescript
// 任务状态枚举
enum TaskStatus {
  PENDING_VALIDATION = 'pending_validation',
  PARSING = 'parsing',
  SIMULATING = 'simulating',
  NOISE_LOADING = 'noise_loading',
  PREPROCESSING = 'preprocessing',
  INVERTING = 'inverting',
  COMPLETED = 'completed',
  ERROR = 'error',
  ROLLBACK = 'rollback'
}

// 预警级别
enum AlertLevel {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical'
}

// 反演算法类型
enum InversionAlgorithm {
  FERNALD = 'fernald',
  KLETT = 'klett',
  OPTIMAL_ESTIMATION = 'optimal_estimation'
}

// 审批状态
enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

// 用户角色
enum UserRole {
  LIDAR_SCIENTIST = 'lidar_scientist',
  DATA_PROCESSOR = 'data_processor',
  PROJECT_MANAGER = 'project_manager',
  CHIEF_SCIENTIST = 'chief_scientist'
}

// 激光器参数
interface LaserParams {
  wavelength: number;      // 波长 (nm)
  pulseEnergy: number;     // 脉冲能量 (mJ)
  telescopeDiameter: number; // 望远镜口径 (mm)
  verticalResolution: number; // 垂直分辨率 (m)
}

// 廓线数据点
interface ProfilePoint {
  height: number;          // 高度 (km)
  value: number;           // 数值
}

// 模拟任务
interface SimulationTask {
  id: string;
  name: string;
  region: string;
  description: string;
  status: TaskStatus;
  laserParams: LaserParams;
  algorithm: InversionAlgorithm;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  progress: number;
}

// 回波信号数据
interface EchoSignalData {
  range: number[];         // 距离数组 (km)
  rawSignal: number[];     // 原始回波信号
  rangeCorrected: number[]; // 距离平方校正信号
  snr: number[];           // 信噪比
}

// 反演结果
interface InversionResult {
  taskId: string;
  height: number[];        // 高度数组 (km)
  extinction: number[];    // 消光系数 (1/km)
  backscatter: number[];   // 后向散射系数 (1/km/sr)
  backscatterRatio: number[]; // 后向散射比
  aod: number;             // 气溶胶光学厚度
  algorithm: InversionAlgorithm;
  residuals: number[];     // 残差
  convergence: boolean;    // 是否收敛
}

// 预警记录
interface AlertRecord {
  id: string;
  taskId: string;
  level: AlertLevel;
  type: string;
  message: string;
  timestamp: string;
  resolved: boolean;
  resolvedBy?: string;
}

// 审批记录
interface ApprovalRecord {
  id: string;
  taskId: string;
  level: number;           // 1: 数据处理员, 2: 项目负责人
  status: ApprovalStatus;
  approverId: string;
  approverName: string;
  comments: string;
  createdAt: string;
}
```

### 4.2 API 端点

| 方法 | 路径 | 描述 | 请求体 | 响应体 |
|------|------|------|--------|--------|
| POST | `/api/auth/login` | 用户登录 | `{username, password}` | `{token, user}` |
| GET | `/api/tasks` | 获取任务列表 | Query: `status, region, page, pageSize` | `{items, total, page, pageSize}` |
| POST | `/api/tasks` | 创建模拟任务 | `{name, region, description, laserParams, algorithm, profileFiles}` | `{taskId}` |
| GET | `/api/tasks/:id` | 获取任务详情 | - | `SimulationTask` |
| GET | `/api/tasks/:id/signal` | 获取回波信号数据 | - | `EchoSignalData` |
| GET | `/api/tasks/:id/inversion` | 获取反演结果 | - | `InversionResult` |
| GET | `/api/tasks/:id/alerts` | 获取任务预警列表 | - | `AlertRecord[]` |
| POST | `/api/tasks/:id/algorithm` | 调整反演算法 | `{algorithm, params}` | `{success}` |
| POST | `/api/tasks/:id/retry` | 重试任务 | - | `{success}` |
| GET | `/api/tasks/:id/report` | 生成并下载PDF报告 | - | PDF文件流 |
| GET | `/api/tasks/:id/export` | 导出原始数据 | Query: `format, wavelength, resolution, noiseLevel` | CSV/JSON文件流 |
| GET | `/api/approvals/pending` | 待我审批列表 | - | `ApprovalRecord[]` |
| POST | `/api/approvals/:id` | 审批操作 | `{status, comments}` | `{success}` |
| GET | `/api/monitor/regions` | 地区异常监控 | - | `{regions, pausedRegions}` |
| POST | `/api/monitor/regions/:code/resume` | 恢复地区任务 | - | `{success}` |
| GET | `/api/monitor/database` | 大气成分数据库检索 | Query: `region, wavelength, dateRange` | `{items, total}` |
| GET | `/api/system/stats` | 系统统计数据 | Query: `period` | `{completionRate, convergenceCount, avgSnr, trends}` |
| GET | `/api/recommendations` | 智能推荐 | Query: `laserParams, region` | `{smoothingWindow, constraints, similarCases}` |
| GET | `/api/ws/tasks/:id` | WebSocket实时状态 | - | 状态流 |

## 5. 后端架构图

```mermaid
graph LR
    subgraph "接口层 Controllers"
        C1["任务控制器 TaskController"]
        C2["审批控制器 ApprovalController"]
        C3["监控控制器 MonitorController"]
        C4["系统控制器 SystemController"]
        C5["推荐控制器 RecommendController"]
        C6["认证控制器 AuthController"]
    end

    subgraph "服务层 Services"
        S1["任务服务 TaskService"]
        S2["模拟引擎 SimulationService"]
        S3["反演服务 InversionService"]
        S4["审批服务 ApprovalService"]
        S5["预警服务 AlertService"]
        S6["报告服务 ReportService"]
        S7["推荐服务 RecommendationService"]
        S8["用户服务 UserService"]
    end

    subgraph "数据层 Repositories"
        R1["任务仓储 TaskRepository"]
        R2["结果仓储 ResultRepository"]
        R3["审批仓储 ApprovalRepository"]
        R4["预警仓储 AlertRepository"]
        R5["用户仓储 UserRepository"]
    end

    subgraph "数据存储"
        D1["SQLite 数据库"]
        D2["文件系统"]
    end

    C1 --> S1
    C2 --> S4
    C3 --> S5
    C4 --> S1
    C5 --> S7
    C6 --> S8

    S1 --> S2
    S1 --> S3
    S1 --> S5
    S1 --> S6
    S2 --> S3
    S4 --> S5

    S1 --> R1
    S3 --> R2
    S4 --> R3
    S5 --> R4
    S8 --> R5
    S7 --> R1
    S7 --> R2

    R1 --> D1
    R2 --> D1
    R3 --> D1
    R4 --> D1
    R5 --> D1
    S6 --> D2
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USERS ||--o{ TASKS : creates
    USERS ||--o{ APPROVALS : approves
    USERS ||--o{ ALERTS : resolves
    TASKS ||--|| SIMULATION_RESULTS : has
    TASKS ||--o{ ALERTS : has
    TASKS ||--o{ APPROVALS : has
    TASKS ||--o{ ALGORITHM_LOGS : has
    TASKS ||--o{ EXPORT_RECORDS : has
    REGIONS ||--o{ TASKS : "belongs to"

    USERS {
        string id PK
        string username
        string password_hash
        string name
        string role
        datetime created_at
    }

    TASKS {
        string id PK
        string name
        string region_code FK
        string description
        string status
        string algorithm
        json laser_params
        string created_by FK
        datetime created_at
        datetime updated_at
        float progress
    }

    SIMULATION_RESULTS {
        string id PK
        string task_id FK
        json echo_signal
        json inversion_result
        json quality_metrics
        datetime completed_at
    }

    ALERTS {
        string id PK
        string task_id FK
        string level
        string type
        string message
        boolean resolved
        string resolved_by FK
        datetime created_at
        datetime resolved_at
    }

    APPROVALS {
        string id PK
        string task_id FK
        int level
        string status
        string approver_id FK
        string comments
        datetime created_at
    }

    ALGORITHM_LOGS {
        string id PK
        string task_id FK
        string from_algorithm
        string to_algorithm
        string reason
        string adjusted_by FK
        datetime created_at
    }

    REGIONS {
        string code PK
        string name
        float latitude
        float longitude
        boolean paused
        int consecutive_deviation_count
        datetime last_deviation_at
    }

    EXPORT_RECORDS {
        string id PK
        string task_id FK
        string format
        string export_type
        json filters
        string file_path
        string exported_by FK
        datetime created_at
    }
```

### 6.2 数据定义语言

```sql
-- 用户表
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('lidar_scientist', 'data_processor', 'project_manager', 'chief_scientist')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 地区表
CREATE TABLE regions (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  paused INTEGER DEFAULT 0,
  consecutive_deviation_count INTEGER DEFAULT 0,
  last_deviation_at DATETIME
);

-- 任务表
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region_code TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending_validation'
    CHECK (status IN ('pending_validation', 'parsing', 'simulating', 'noise_loading', 'preprocessing', 'inverting', 'completed', 'error', 'rollback')),
  algorithm TEXT NOT NULL DEFAULT 'fernald'
    CHECK (algorithm IN ('fernald', 'klett', 'optimal_estimation')),
  laser_params TEXT NOT NULL,
  molecular_profile TEXT,
  aerosol_profile TEXT,
  created_by TEXT NOT NULL,
  progress REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (region_code) REFERENCES regions(code),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 模拟结果表
CREATE TABLE simulation_results (
  id TEXT PRIMARY KEY,
  task_id TEXT UNIQUE NOT NULL,
  echo_signal TEXT NOT NULL,
  inversion_result TEXT,
  quality_metrics TEXT,
  completed_at DATETIME,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

-- 预警记录表
CREATE TABLE alerts (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'critical')),
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  resolved INTEGER DEFAULT 0,
  resolved_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (resolved_by) REFERENCES users(id)
);

-- 审批记录表
CREATE TABLE approvals (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level IN (1, 2)),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  approver_id TEXT,
  comments TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (approver_id) REFERENCES users(id)
);

-- 算法调整日志表
CREATE TABLE algorithm_logs (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  from_algorithm TEXT NOT NULL,
  to_algorithm TEXT NOT NULL,
  reason TEXT NOT NULL,
  adjusted_by TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (adjusted_by) REFERENCES users(id)
);

-- 导出记录表
CREATE TABLE export_records (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  format TEXT NOT NULL,
  export_type TEXT NOT NULL,
  filters TEXT,
  file_path TEXT NOT NULL,
  exported_by TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (exported_by) REFERENCES users(id)
);

-- 索引
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_region ON tasks(region_code);
CREATE INDEX idx_tasks_created_by ON tasks(created_by);
CREATE INDEX idx_tasks_created_at ON tasks(created_at);
CREATE INDEX idx_alerts_task ON alerts(task_id);
CREATE INDEX idx_alerts_resolved ON alerts(resolved);
CREATE INDEX idx_approvals_task ON approvals(task_id);
CREATE INDEX idx_approvals_status ON approvals(status);
```

### 6.3 初始数据

```sql
-- 初始地区数据
INSERT INTO regions (code, name, latitude, longitude) VALUES
('beijing', '北京', 39.9042, 116.4074),
('shanghai', '上海', 31.2304, 121.4737),
('guangzhou', '广州', 23.1291, 113.2644),
('chengdu', '成都', 30.5728, 104.0668),
('xian', '西安', 34.3416, 108.9398);

-- 初始用户数据 (密码均为 123456)
INSERT INTO users (id, username, password_hash, name, role) VALUES
('u001', 'scientist1', '$2b$10$...hash...', '张研究员', 'lidar_scientist'),
('u002', 'processor1', '$2b$10$...hash...', '李处理员', 'data_processor'),
('u003', 'manager1', '$2b$10$...hash...', '王主任', 'project_manager'),
('u004', 'chief1', '$2b$10$...hash...', '陈首席', 'chief_scientist');
```
