# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目目标

**核心目标**：帮助杨帆拿到深圳/广州 ML 算法工程师 offer（18K+）

**当前状态**（2026-05）：
- 优势：深大硕士、无监督特征选择研究、ICONIP 一作在投、专利一项
- 短板：无实习经历、算法刷题刚起步、C++/SQL 学习中

**每次交互原则**：产出必须服务于求职目标，输出要可落地、可追踪。

## 常用命令

```bash
python server.py                           # 启动服务（端口 8765）
python resources/ml_interview_qa.py        # ML 面试自测
python resources/leetcode_practice.py      # LeetCode 刷题框架
python resources/job_tracker.py            # 投递跟踪
```

无构建步骤，HTML/JS 直接由 server.py 静态服务。

## 架构

```
Browser ──HTTP──▶ server.py (port 8765) ──read/write──▶ data/*.json
  │
  ├─ dashboard.html ─┬─ data.js (DataStore)
  │                   └─ widgets.js (仅 dashboard)
  ├─ daily_checklist.html ── data.js
  ├─ plan.html (x8) ──────── ../data.js
  └─ resources/learning_hub.html
```

- `data.js` — DataStore 封装 HTTP 请求，server 离线时降级到 localStorage
- `widgets.js` — 5 个 UI 组件（Calendar、Todo、Journal、ApplicationTracker、WeeklySummary）
- `server.py` — API: `/api/data/{key}`（GET/POST）、`/api/upload`、`/api/list`

## 数据分离架构

```
workwork/
├── private/                    ← 私人数据（.gitignore 排除）
│   ├── resume/                 ← 简历文件
│   ├── analysis/               ← JD分析、公司清单、差距分析
│   └── leetcode/               ← LeetCode刷题清单
├── data/                       ← 用户数据（已排除）
│   ├── *.json                  ← 任务状态、备注
│   └── uploads/                ← 上传文件
└── [项目框架文件]               ← 可开源
```

**设计原则**：
- 项目框架（HTML/JS/Python）可开源，不含个人信息
- 私人数据（简历/分析/任务状态）存储在 `private/` 和 `data/`，均被 `.gitignore` 排除
- 用户使用时只需创建 `private/` 目录并填写个人信息

## 文件与计划页联动

月度产出物通过 DataStore 的 `note`/`files` 字段与计划页关联：

```json
// data/plan-YYYY-MM.json
{
  "task-id": {
    "done": true,
    "note": "📄 filename.md — 简要描述",
    "files": ["../private/analysis/filename.md"]
  }
}
```

私人文件放在 `private/` 对应子目录，plan.html 通过相对路径引用。

## 每月差距分析

每月应创建 `YYYY-MM/gap_analysis.md`，内容包括：
- 当前实力评估（5 维度打分）
- 岗位要求匹配度
- 核心差距与行动项
- 本月进展追踪
- 下月重点计划

文件创建后，更新 `data/plan-YYYY-MM.json` 的 `gap-analysis` 任务。

## 开发注意事项

- 无构建步骤，改完刷新浏览器
- plan.html 有 8 个副本，全局修改用 Glob 找到所有再逐个编辑
- 子目录页面用 `../` 相对路径引入 data.js/widgets.js
- data key 只允许字母数字、连字符和下划线
