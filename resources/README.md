# resources/ — 求职备战工具集

## 使用顺序

按时间线排列，从上到下即为使用顺序：

| 文件 | 使用月份 | 用途 | 怎么用 |
|------|----------|------|--------|
| `leetcode_practice.py` | 5月起 | 算法题本地练习框架 | `python leetcode_practice.py`，在 stub 函数中写代码，取消注释测试用例验证 |
| `cpp_learning_guide.py` | 6月起 | C++ 学习路线 + 速查表 | `python cpp_learning_guide.py` 看大纲，`python cpp_learning_guide.py cheat` 打印速查表 |
| `ml_interview_qa.py` | 7月起 | ML 面试自测系统 | `python ml_interview_qa.py`，随机抽3题模拟面试，自评打分 |
| `job_tracker.py` | 8月起 | 投递进度追踪 | `python job_tracker.py`，交互式增删改查，自动创建 `companies.csv` |

## 依赖

- Python 3.8+
- 无需额外 pip 安装（全部使用标准库）

## 数据文件

- `companies.csv` — `job_tracker.py` 首次运行时自动创建，UTF-8 编码
- 各 HTML 计划页面的进度数据存储在浏览器 localStorage 中
