# 求职备战工作台

面向 2026 秋招的个人任务管理与学习追踪系统。纯本地运行，无需外部依赖。

## 功能特性

- 📅 **月度计划管理**：8 个月度计划页面，支持任务勾选、备注、附件
- 📋 **每日打卡**：LeetCode、ML 面试、SQL/C++ 三合一打卡系统
- 📊 **数据可视化**：Dashboard 展示打卡进度、任务完成率
- 📚 **学习资源中心**：LeetCode、ML/DL、SQL、求职准备四大模块
- 💾 **数据持久化**：本地 JSON 存储，支持离线使用

## 快速开始

```bash
# 1. 克隆项目
git clone https://github.com/Youngood-0720/my-workwork.git
cd my-workwork

# 2. 启动服务
python server.py

# 3. 浏览器自动打开 http://localhost:8765
```

## 项目结构

```
workwork/
├── dashboard.html              # 主面板
├── daily_checklist.html        # 每日打卡
├── 2026-05-May/               # 5月计划
│   └── plan.html
├── 2026-06-June/              # 6月计划
├── ...                         # 更多月份
├── resources/                  # 学习资源
│   ├── learning_hub.html       # 学习资源中心
│   ├── leetcode_practice.py    # LeetCode 练习框架
│   ├── ml_interview_qa.py      # ML 面试自测
│   └── ...
├── server.py                   # 本地服务器
├── data.js                     # 数据存储客户端
└── widgets.js                  # UI 组件库
```

## 数据分离

项目采用**框架与数据分离**架构：

- **项目框架**（可开源）：HTML/JS/Python 文件
- **用户数据**（私人）：`data/*.json` + `private/` 目录

### 私人数据目录

```
private/                        # .gitignore 排除
├── resume/                     # 简历文件
├── analysis/                   # JD分析、公司清单、差距分析
└── leetcode/                   # LeetCode刷题清单
```

**使用方式**：
1. 项目框架已包含示例任务定义
2. 用户运行后，任务状态自动保存到 `data/*.json`
3. 私人文件（简历、分析）存储在 `private/`，不会被 Git 追踪

## CLI 工具

```bash
# LeetCode 练习
python resources/leetcode_practice.py

# ML 面试自测
python resources/ml_interview_qa.py
python resources/ml_interview_qa.py -c 特征工程  # 按分类练习

# C++ 学习指南
python resources/cpp_learning_guide.py
python resources/cpp_learning_guide.py cheat      # 速查表

# 投递追踪
python resources/job_tracker.py
```

## 技术栈

- **前端**：原生 HTML/CSS/JavaScript（无框架）
- **后端**：Python `http.server`（标准库）
- **存储**：JSON 文件 + localStorage 降级
- **构建**：无构建步骤，直接运行

## 开发说明

- 修改 `widgets.js` 后刷新浏览器即可生效
- `plan.html` 有 8 个副本，结构一致
- 数据 key 只允许字母数字、连字符和下划线
- 详见 [CLAUDE.md](CLAUDE.md)

## 许可证

MIT License
