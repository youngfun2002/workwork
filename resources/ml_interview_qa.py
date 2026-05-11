# -*- coding: utf-8 -*-
"""
ML 算法岗面试自测系统
用法：python ml_interview_qa.py
每次随机抽取 N 道题，你需要用口语回答（模拟面试场景）。
回答完后查看参考要点，自己打分（0-3分）。
"""

import random
import time

# ============================================================
# 面试题库（按类别组织）
# ============================================================

QUESTIONS = {

    "特征工程与降维（你的核心卖点）": [
        {
            "q": "请介绍特征选择的主要方法体系（Filter / Wrapper / Embedded），各自的优缺点是什么？",
            "key_points": [
                "Filter：基于统计指标(方差/相关系数/互信息)，与模型无关，计算快但忽略特征间交互",
                "Wrapper：递归特征消除(RFE)，用模型性能评估子集，效果好但计算成本高O(2^n)",
                "Embedded：LASSO(L1正则化)、树模型特征重要性，训练过程中自动选择，是最实用的方法",
                "实际场景：特征数>10000时选Filter初筛→Embedded精选"
            ]
        },
        {
            "q": "PCA 的数学原理是什么？它有什么局限性？",
            "key_points": [
                "本质：对协方差矩阵做特征分解，取前k大特征值对应的特征向量，将数据投影到低维超平面",
                "步骤：中心化→协方差矩阵→特征分解→取前k个→投影",
                "局限性：①线性降维(非线性数据不行) ②对异常值敏感 ③方差小的方向可能包含重要判别信息",
                "对比：t-SNE/UMAP适合可视化但不适合作为特征输入下游模型"
            ]
        },
        {
            "q": "L1 正则化和 L2 正则化有什么区别？为什么 L1 可以产生稀疏解？",
            "key_points": [
                "L1(拉普拉斯先验)：约束在菱形区域，最优解容易落在坐标轴上→产生稀疏解→天然做特征选择",
                "L2(高斯先验)：约束在圆形区域，收缩权重但不稀疏→防止过拟合",
                "画图解释：目标函数等高线与约束区域相切，L1的角点更容易被切到",
                "Elastic Net = L1+L2，结合两者优点"
            ]
        },
        {
            "q": "你在无监督特征选择研究中，用到了哪些方法？效果如何评估？",
            "key_points": [
                "这是你的机会！准备一个3分钟的故事：你的方法是什么→为什么选它→实验结果如何→与baseline对比",
                "无监督特征选择的评估通常用聚类性能(ACC/NMI/ARI)或分类器在下游任务的表现",
                "要能讲清楚你方法的创新点和局限性——坦诚说局限反而显得专业"
            ]
        },
    ],

    "机器学习基础": [
        {
            "q": "过拟合和欠拟合分别是什么？如何解决过拟合？",
            "key_points": [
                "过拟合：训练集上表现好、验证集上表现差→模型记住了噪声",
                "欠拟合：训练集上表现就差→模型容量不够",
                "解决过拟合：①更多数据/数据增强 ②正则化(L1/L2/Dropout) ③早停(Early Stopping) ④减少模型参数 ⑤集成(Bagging)",
                "面试官可能会追问：Dropout为什么work？(答：相当于每次训练一个子网络，集成平均)"
            ]
        },
        {
            "q": "偏差(Bias)和方差(Variance)的权衡是什么？",
            "key_points": [
                "偏差：模型预测的期望与真实值的差距→衡量模型拟合能力",
                "方差：模型预测的波动程度→衡量模型稳定性",
                "简单模型：高偏差+低方差；复杂模型：低偏差+高方差",
                "总误差 = Bias² + Variance + 不可约误差",
                "面试官追问：深度学习模型参数量巨大为何不过拟合？→答：隐式正则化/SGD的噪声/过参数化的双下降现象"
            ]
        },
        {
            "q": "解释一下交叉验证(Cross Validation)怎么做？K 取多大合适？",
            "key_points": [
                "将数据分成K份，每次用K-1份训练、1份验证，重复K次取平均",
                "K=5或10常用；K=N是留一法(LOOCV)，计算量大但偏差小",
                "关键：验证集不能碰测试集！分层采样(StratifiedKFold)处理类别不平衡",
                "时间序列数据用TimeSeriesSplit，不能随机打乱"
            ]
        },
        {
            "q": "AUC 的含义是什么？为什么它比准确率(Accuracy)更好？",
            "key_points": [
                "AUC = 随机抽一个正样本和一个负样本，正样本预测值>负样本的概率",
                "对类别不平衡不敏感(改变阈值不影响AUC)",
                "Accuracy的问题：正样本仅1%时，全预测负就能得99%准确率→但AUC只有0.5",
                "AUC只看排序能力，不看绝对预测值"
            ]
        },
        {
            "q": "GBDT 和 XGBoost 的核心区别是什么？",
            "key_points": [
                "GBDT：一阶导数(梯度)拟合残差，只支持CART树",
                "XGBoost：二阶导数(牛顿法)收敛更快；引入正则项(叶节点数+L2)；列采样防过拟合；支持自定义损失函数",
                "LightGBM在此基础上：基于直方图的算法→更快；Leaf-wise生长→更准但可能过拟合",
                "工程经验：GBDT做baseline，XGBoost/LightGBM做主力"
            ]
        },
    ],

    "深度学习与 PyTorch": [
        {
            "q": "Batch Normalization 的原理是什么？训练和测试阶段有什么不同？",
            "key_points": [
                "对每个mini-batch做标准化(zero-mean + unit-variance)→再加可学习的scale(γ)和shift(β)",
                "好处：加速收敛(可以用更大学习率)、减少对初始化的敏感性、有轻微正则化效果",
                "训练时用mini-batch的均值/方差；测试时用训练期间积累的滑动平均均值/方差",
                "追问：BatchNorm放在激活函数前还是后？→原始论文放在激活前(Wx+b之后激活前)，但实践中前后都有用"
            ]
        },
        {
            "q": "解释一下 Transformer 的 Self-Attention 机制。为什么它比 RNN/LSTM 好？",
            "key_points": [
                "Q(查询)、K(键)、V(值)都来自同一个输入→计算Q与所有K的相似度→softmax加权V",
                "Attention(Q,K,V) = softmax(QK^T/√d_k)V",
                "优势：①并行计算(不像RNN串行) ②长距离依赖(直接连接任意位置) ③可解释性(注意力权重可视化)",
                "局限性：O(n²)复杂度(序列长时内存炸)，所以有了Longformer/BigBird等改进",
                "即使你不做NLP，Transformer也是必考题"
            ]
        },
        {
            "q": "PyTorch 中 model.train() 和 model.eval() 的区别是什么？",
            "key_points": [
                "影响Dropout和BatchNorm两个层的behavior",
                "train()→Dropout生效、BN用当前batch统计量",
                "eval()→Dropout关闭、BN用训练期累计的滑动平均",
                "忘记切换是常见bug！推理时必须eval()，否则结果不稳定"
            ]
        },
    ],

    "项目与工程": [
        {
            "q": "请介绍一下你独立搭建训练框架的经历。你遇到了哪些技术难点？",
            "key_points": [
                "STAR法则：背景(做什么任务)→任务(为什么需要自己搭)→行动(你做了什么设计决策)→结果(效果如何)",
                "可能的难点：①数据处理pipeline的设计 ②训练/验证/测试集划分策略 ③超参数管理 ④实验记录与复现 ⑤多GPU训练",
                "面试官想看的是：你遇到问题怎么思考、怎么做tradeoff",
                "准备时可强调：你的框架解决了什么具体的痛点？"
            ]
        },
        {
            "q": "数据量很大的时候，怎么设计数据处理 pipeline？",
            "key_points": [
                "PyTorch DataLoader + Dataset 自定义数据类",
                "多进程加载(num_workers>0)、预取(prefetch_factor)、pin_memory加速GPU传输",
                "流式处理：不一次性加载到内存，用IterableDataset逐条读取",
                "数据预处理尽量离线做好存成二进制格式(HDF5/LMDB/TFRecord)"
            ]
        },
        {
            "q": "模型部署上线时，需要考虑哪些问题？",
            "key_points": [
                "推理速度：模型压缩(剪枝/量化/蒸馏)、ONNX导出、TensorRT优化",
                "版本管理：模型版本+数据版本+代码版本一一对应",
                "监控：线上模型效果衰减检测(数据漂移/概念漂移)",
                "答这个问题时别硬装——说你了解基本原理但缺乏实际部署经验，坦诚比胡编好"
            ]
        },
    ],
}


def run_quiz():
    """随机出题，模拟面试节奏"""
    all_questions = []
    for cat, qs in QUESTIONS.items():
        for q in qs:
            all_questions.append((cat, q))

    print("=" * 60)
    print("  ML 算法岗面试自测")
    print("  每次随机 3 道题，用口语回答后看要点自评")
    print("=" * 60)

    selected = random.sample(all_questions, min(3, len(all_questions)))

    for idx, (cat, item) in enumerate(selected, 1):
        print(f"\n{'─'*60}")
        print(f"📝 第 {idx} 题 [{cat}]")
        print(f"{'─'*60}")
        print(f"\n   {item['q']}\n")

        input("   按 Enter 查看参考要点...")

        print(f"\n   📋 参考要点：")
        for i, point in enumerate(item['key_points'], 1):
            print(f"     {i}. {point}")

        print(f"\n   🔢 自评（0=完全不会 / 1=有印象但不系统 / 2=能讲但缺细节 / 3=能系统完整回答）：")
        try:
            score = int(input("   你的评分: ").strip())
        except ValueError:
            score = 0

        emoji = {0: "😰", 1: "🤔", 2: "👍", 3: "💪"}
        print(f"   {emoji.get(score, '')} 得分: {score}/3")

        if idx < len(selected):
            print("\n   ⏸️  准备下一题...")
            time.sleep(1)

    print(f"\n{'='*60}")
    print("  自测结束。记录薄弱点，两周后重测。")
    print(f"{'='*60}")


if __name__ == "__main__":
    run_quiz()
