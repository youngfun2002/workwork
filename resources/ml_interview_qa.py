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
        {
            "q": "无监督特征选择和有监督特征选择的核心区别是什么？无监督场景下如何评估特征好坏？",
            "key_points": [
                "核心区别：无监督没有标签，无法直接用信息增益、卡方检验等有监督指标",
                "无监督评估指标：①重构误差(自编码器) ②方差保留率(PCA) ③聚类性能(ACC/NMI/ARI) ④下游任务表现",
                "常见方法：方差阈值、拉普拉斯得分(Laplacian Score)、多聚类融合、自编码器特征重要性",
                "难点：没有标签时，'好特征'的定义本身就是模糊的——这是研究的核心问题"
            ]
        },
        {
            "q": "如何处理高维小样本数据的特征选择？有什么特殊技巧？",
            "key_points": [
                "高维小样本(n<<p)的挑战：①维度灾难 ②过拟合风险高 ③计算成本大",
                "策略：①先用Filter方法快速降维 ②使用正则化方法(L1/Elastic Net) ③集成特征选择(多次采样+投票)",
                "技巧：①特征分组(相关特征聚类后每组选一个) ②使用领域知识预筛选 ③降维后再做特征选择",
                "与研究结合：你的无监督特征选择方法如何处理这种情况？"
            ]
        },
        {
            "q": "互信息(Mutual Information)在特征选择中如何使用？它比相关系数好在哪？",
            "key_points": [
                "互信息衡量两个变量的统计依赖性，不限于线性关系",
                "公式：I(X;Y) = H(X) + H(Y) - H(X,Y)，值越大说明越相关",
                "优势：①能捕捉非线性关系 ②对离散/连续变量都适用 ③归一化后范围[0,1]",
                "局限：①需要估计概率分布(连续变量需要离散化或核密度估计) ②计算量比相关系数大",
                "实际应用：Filter方法中常用互信息排序特征"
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
        {
            "q": "SVM 的核心思想是什么？核函数的作用是什么？",
            "key_points": [
                "核心思想：找到最大间隔的超平面分开数据，支持向量是离超平面最近的点",
                "软间隔：允许部分样本违反间隔约束，C参数控制惩罚力度",
                "核函数：将低维不可分的数据映射到高维空间使其线性可分",
                "常用核函数：线性核(快)、RBF核(通用)、多项式核",
                "面试追问：SVM和逻辑回归的区别？→SVM关注边界点(支持向量)，LR关注所有点"
            ]
        },
        {
            "q": "K-Means 算法的步骤是什么？有什么局限性？如何选择 K？",
            "key_points": [
                "步骤：①随机选K个中心 ②将每个点分配到最近的中心 ③重新计算中心 ④重复直到收敛",
                "局限性：①需要预设K ②对初始化敏感(用K-Means++改进) ③假设簇是凸形/球形 ④对异常值敏感",
                "选K方法：肘部法则(看SSE拐点)、轮廓系数(Silhouette)、Gap Statistic",
                "改进：Mini-Batch K-Means(大数据)、K-Medoids(对异常值鲁棒)"
            ]
        },
        {
            "q": "解释一下贝叶斯定理，以及朴素贝叶斯分类器的'朴素'体现在哪？",
            "key_points": [
                "贝叶斯定理：P(A|B) = P(B|A)P(A)/P(B)，后验 = 似然×先验/证据",
                "朴素贝叶斯：假设所有特征在给定类别下条件独立",
                "为什么'朴素'还有效？①实际中不需要真的独立，只需相关性不太强 ②高偏差低方差，小样本下表现好",
                "应用：文本分类(垃圾邮件过滤)效果很好，因为词频特征近似独立"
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
        {
            "q": "梯度消失和梯度爆炸是什么？如何解决？",
            "key_points": [
                "梯度消失：深层网络反向传播时梯度连乘趋近于0，前面的层学不动",
                "梯度爆炸：梯度连乘趋近于∞，参数更新过猛",
                "解决梯度消失：①ReLU激活函数 ②残差连接(ResNet) ③BatchNorm ④LSTM门控机制",
                "解决梯度爆炸：①梯度裁剪(Gradient Clipping) ②权重初始化(Xavier/He) ③学习率衰减",
                "面试追问：为什么ReLU能缓解梯度消失？→正区间梯度恒为1，不会连乘趋近0"
            ]
        },
        {
            "q": "什么是 Dropout？为什么它能防止过拟合？",
            "key_points": [
                "训练时随机将部分神经元输出置为0，概率为p",
                "防止过拟合的原因：①每次训练相当于训练一个子网络 ②测试时相当于集成所有子网络的平均 ③减少神经元间的共适应(co-adaptation)",
                "测试时：不做Dropout，但将权重乘以(1-p)来补偿",
                "追问：Dropout rate一般设多少？→隐藏层0.5，输入层0.1-0.2"
            ]
        },
        {
            "q": "学习率调度策略有哪些？怎么选？",
            "key_points": [
                "StepLR：每隔N个epoch衰减γ倍，简单常用",
                "CosineAnnealingLR：余弦退火，学习率先大后小，适合SGD",
                "ReduceLROnPlateau：监控指标，停滞时自动衰减",
                "Warmup：训练初期线性增大学习率，稳定训练(Transformer常用)",
                "选择：SGD+Momentum用CosineAnnealing；Adam用ReduceLROnPlateau或固定学习率"
            ]
        },
        {
            "q": "Adam 优化器的原理是什么？和 SGD 有什么区别？",
            "key_points": [
                "Adam = Momentum + RMSprop：一阶矩估计(动量) + 二阶矩估计(自适应学习率)",
                "公式：m_t = β1*m_{t-1} + (1-β1)*g_t（动量）；v_t = β2*v_{t-1} + (1-β2)*g_t²（自适应）",
                "优势：①收敛快 ②对超参数不敏感 ③适合稀疏梯度",
                "劣势：①泛化性可能不如SGD ②在某些任务上会卡在sharp minima",
                "经验：快速验证用Adam，最终训练用SGD+Momentum+CosineAnnealing"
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
        {
            "q": "如何设计一个可复现的实验流程？",
            "key_points": [
                "随机种子：固定Python/NumPy/PyTorch/CUDA的随机种子",
                "环境管理：requirements.txt / conda environment / Docker镜像",
                "配置管理：用yaml/json管理超参数，不要硬编码",
                "实验记录：MLflow/WandB/TensorBoard记录loss曲线、超参数、模型checkpoint",
                "版本控制：代码用Git，大文件用DVC/Git LFS"
            ]
        },
    ],

    "搜广推（推荐系统）": [
        {
            "q": "推荐系统的基本架构是什么？召回和排序分别做什么？",
            "key_points": [
                "经典两阶段：召回(Recall) → 精排(Ranking) → 重排(Re-ranking)",
                "召回：从百万级候选中快速筛出千级别，要求速度快、覆盖广",
                "精排：对召回结果精细打分，要求准确率高，可以用复杂模型",
                "重排：考虑多样性、新鲜度、业务规则等",
                "面试追问：召回有哪些方法？→双塔模型、ItemCF/UserCF、FM/FFM、图召回"
            ]
        },
        {
            "q": "CTR 预估的经典模型有哪些？DeepFM 的原理是什么？",
            "key_points": [
                "经典模型：LR → FM → DeepFM → DIN → DIEN",
                "FM：二阶特征交叉，用矩阵分解降低计算复杂度",
                "DeepFM：FM(低阶特征交叉) + DNN(高阶特征交叉)，两者共享embedding",
                "DIN：引入注意力机制，根据用户历史行为动态计算权重",
                "工程经验：实际中Wide&Deep/DeepFM是主流baseline"
            ]
        },
        {
            "q": "冷启动问题怎么解决？",
            "key_points": [
                "用户冷启动：①收集注册信息(年龄/性别/兴趣) ②热门推荐 ③相似用户推荐(用注册信息匹配)",
                "物品冷启动：①基于内容推荐(用物品特征) ②相似物品推荐 ③探索策略(ε-greedy/UCB/Thompson Sampling)",
                "系统冷启动：①专家标注 ②运营规则 ③迁移学习(从其他平台迁移知识)",
                "面试追问：你的特征选择研究和冷启动有什么关系？→特征选择可以帮助提取最有信息量的特征用于冷启动"
            ]
        },
    ],

    "场景题与开放题": [
        {
            "q": "如果你的模型在线上A/B测试效果不好，你怎么排查？",
            "key_points": [
                "排查步骤：①确认实验配置正确 ②检查数据质量(特征穿越/数据缺失) ③对比线上线下指标定义是否一致 ④分析bad case",
                "常见原因：①训练数据和线上数据分布不一致 ②特征工程有bug(数据泄露) ③样本选择偏差 ④指标定义有问题",
                "追问：什么是特征穿越？→用到了未来信息，比如用当天的点击预测当天的转化",
                "态度：系统性排查，不要瞎猜"
            ]
        },
        {
            "q": "如何评估一个特征的价值？",
            "key_points": [
                "离线评估：①信息增益/互信息 ②特征重要性(树模型) ③Permutation Importance ④SHAP值",
                "在线评估：①A/B测试(加入/去掉该特征) ②特征覆盖率 ③特征稳定性(PSI)",
                "实用方法：①先看覆盖率(太低的特征不值得用) ②再看区分度(AUC/IV值) ③最后看稳定性",
                "与研究结合：你的无监督特征选择方法如何评估特征价值？"
            ]
        },
        {
            "q": "如果面试官问你：'你觉得你的研究有什么实际应用价值？'你怎么回答？",
            "key_points": [
                "回答框架：问题背景→你的方法→解决了什么痛点→潜在应用场景",
                "应用场景举例：①高维数据预处理(基因数据/文本数据) ②数据降维可视化 ③模型压缩(减少输入特征) ④可解释性(找出关键特征)",
                "关键：要结合具体场景，不要泛泛而谈",
                "加分项：提到局限性和未来改进方向"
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


def list_categories():
    """列出所有题目分类"""
    print("=" * 60)
    print("  题库分类")
    print("=" * 60)
    for idx, (cat, qs) in enumerate(QUESTIONS.items(), 1):
        print(f"  {idx}. {cat} ({len(qs)}题)")
    print("=" * 60)


def run_by_category(category_idx):
    """按分类出题"""
    categories = list(QUESTIONS.keys())
    if category_idx < 1 or category_idx > len(categories):
        print(f"无效的分类编号，请输入 1-{len(categories)}")
        return

    cat = categories[category_idx - 1]
    questions = QUESTIONS[cat]

    print("=" * 60)
    print(f"  {cat}")
    print(f"  共 {len(questions)} 题")
    print("=" * 60)

    for idx, item in enumerate(questions, 1):
        print(f"\n{'─'*60}")
        print(f"📝 第 {idx} 题")
        print(f"{'─'*60}")
        print(f"\n   {item['q']}\n")

        input("   按 Enter 查看参考要点...")

        print(f"\n   📋 参考要点：")
        for i, point in enumerate(item['key_points'], 1):
            print(f"     {i}. {point}")

        print(f"\n   🔢 自评（0-3）：")
        try:
            score = int(input("   你的评分: ").strip())
        except ValueError:
            score = 0

        emoji = {0: "😰", 1: "🤔", 2: "👍", 3: "💪"}
        print(f"   {emoji.get(score, '')} 得分: {score}/3")

        if idx < len(questions):
            input("\n   按 Enter 继续下一题...")


def main():
    """主菜单"""
    import sys

    if len(sys.argv) > 1:
        if sys.argv[1] == 'list':
            list_categories()
            return
        try:
            cat_idx = int(sys.argv[1])
            run_by_category(cat_idx)
            return
        except ValueError:
            pass

    print("=" * 60)
    print("  ML 算法岗面试自测系统")
    print("=" * 60)
    print("  1. 随机抽题（模拟面试）")
    print("  2. 按分类练习")
    print("  3. 查看题库统计")
    print("=" * 60)

    choice = input("  请选择 (1/2/3): ").strip()

    if choice == '1':
        run_quiz()
    elif choice == '2':
        list_categories()
        cat_idx = int(input("  输入分类编号: ").strip())
        run_by_category(cat_idx)
    elif choice == '3':
        list_categories()
        total = sum(len(qs) for qs in QUESTIONS.values())
        print(f"  总计: {total} 题")
    else:
        print("  无效选择")


if __name__ == "__main__":
    main()
