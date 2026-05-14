/**
 * 数据持久化客户端库
 * 用于HTML页面与本地服务器通信
 */

const DataStore = {
    BASE_URL: 'http://localhost:8765',

    /**
     * 获取数据
     * @param {string} key - 数据键名
     * @returns {Promise<Object>} 数据对象
     */
    async get(key) {
        try {
            const response = await fetch(`${this.BASE_URL}/api/data/${key}`);
            if (!response.ok) throw new Error('Failed to fetch');
            return await response.json();
        } catch (error) {
            console.error('DataStore.get error:', error);
            const local = localStorage.getItem(key);
            return local ? JSON.parse(local) : {};
        }
    },

    /**
     * 保存数据
     * @param {string} key - 数据键名
     * @param {Object} data - 要保存的数据
     * @returns {Promise<boolean>} 是否成功
     */
    async set(key, data) {
        try {
            const response = await fetch(`${this.BASE_URL}/api/data/${key}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (!response.ok) throw new Error('Failed to save');
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('DataStore.set error:', error);
            localStorage.setItem(key, JSON.stringify(data));
            return false;
        }
    },

    /**
     * 上传文件
     * @param {File} file - 文件对象
     * @returns {Promise<{filename: string, url: string}>} 上传结果
     */
    async upload(file) {
        try {
            const formData = new FormData();
            formData.append('file', file);
            const response = await fetch(`${this.BASE_URL}/api/upload`, {
                method: 'POST',
                body: formData
            });
            if (!response.ok) throw new Error('Upload failed');
            return await response.json();
        } catch (error) {
            console.error('DataStore.upload error:', error);
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    const base64 = reader.result.split(',')[1];
                    resolve({
                        filename: file.name,
                        url: `data:${file.type};base64,${base64}`,
                        fallback: true
                    });
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }
    },

    /**
     * 获取文件URL
     * @param {string} filename - 文件名
     * @returns {string} 文件URL
     */
    getFileUrl(filename) {
        return `${this.BASE_URL}/api/files/${filename}`;
    },

    /**
     * 检查服务器是否在线
     * @returns {Promise<boolean>}
     */
    async isOnline() {
        try {
            const response = await fetch(`${this.BASE_URL}/api/list`, {
                method: 'GET',
                signal: AbortSignal.timeout(2000)
            });
            return response.ok;
        } catch {
            return false;
        }
    }
};

/**
 * 鼓励语句库
 */
const EncouragementMessages = [
    "太棒了！继续保持！",
    "完成一项！你比想象中更强大",
    "今天的努力，明天的收获",
    "一步一个脚印，稳扎稳打",
    "执行力满分！",
    "又进步了一点点",
    "坚持就是胜利，你做到了",
    "优秀是一种习惯，你正在养成",
    "每完成一项，离目标更近一步",
    "效率高手就是你",
    "保持这个节奏！",
    "完成比完美更重要，做得好",
    "你的自律值得表扬",
    "稳稳的幸福，稳稳的进步",
    "这就是传说中的行动力吗",
    "今天的你，比昨天更优秀",
    "任务-1，成就感+1",
    "厉害了，继续冲！",
    "你的时间管理能力在提升",
    "给自己点个赞！"
];

/**
 * 显示鼓励语句
 */
function showEncouragement() {
    const msg = EncouragementMessages[Math.floor(Math.random() * EncouragementMessages.length)];

    // 创建toast元素
    const toast = document.createElement('div');
    toast.className = 'encouragement-toast';
    toast.innerHTML = `
        <span class="toast-icon">✨</span>
        <span class="toast-text">${msg}</span>
    `;
    document.body.appendChild(toast);

    // 动画显示
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    // 2秒后消失
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

/**
 * 任务详情弹窗组件
 */
class TaskDetailModal {
    constructor() {
        this.modal = null;
        this.currentTask = null;
        this.currentFiles = [];
        this.create();
    }

    create() {
        const modalHTML = `
        <div id="task-detail-modal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%;
            background:rgba(0,0,0,0.7); z-index:1000; justify-content:center; align-items:center;">
            <div style="background:#1e293b; border-radius:16px; padding:24px; width:90%; max-width:500px;
                max-height:80vh; overflow-y:auto; border:1px solid #334155;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                    <h3 id="modal-title" style="color:#fff; font-size:1.1em;">任务详情</h3>
                    <button onclick="taskModal.close()" style="background:none; border:none; color:#94a3b8;
                        font-size:1.5em; cursor:pointer; padding:4px 8px;">&times;</button>
                </div>

                <div style="margin-bottom:16px; padding:12px; background:#0f172a; border-radius:8px;">
                    <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                        <input type="checkbox" id="modal-checkbox" style="width:20px; height:20px; accent-color:#38bdf8;"
                            onchange="taskModal.onCheckboxChange()">
                        <span id="modal-task-label" style="color:#e2e8f0; font-size:1em;">任务名称</span>
                    </label>
                    <div id="modal-desc" style="color:#94a3b8; font-size:0.85em; margin-top:8px; margin-left:30px;"></div>
                    <div id="modal-deadline" style="color:#f87171; font-size:0.8em; margin-top:4px; margin-left:30px;"></div>
                </div>

                <div style="margin-bottom:16px;">
                    <label style="display:block; color:#94a3b8; font-size:0.85em; margin-bottom:6px;">
                        📝 备注
                    </label>
                    <textarea id="modal-note" placeholder="记录完成情况、遇到的问题、学到的知识..." rows="4"
                        style="width:100%; background:#0f172a; border:1px solid #334155; border-radius:8px;
                        padding:10px; color:#e2e8f0; font-size:0.9em; resize:vertical;"></textarea>
                </div>

                <div style="margin-bottom:16px;">
                    <label style="display:block; color:#94a3b8; font-size:0.85em; margin-bottom:6px;">
                        📎 附件（截图、PDF等）
                    </label>
                    <div id="modal-files" style="margin-bottom:8px;"></div>
                    <div style="display:flex; gap:8px;">
                        <input type="file" id="modal-file-input" style="display:none;"
                            accept="image/*,.pdf,.doc,.docx,.txt,.py,.ipynb">
                        <button onclick="document.getElementById('modal-file-input').click()"
                            style="background:#334155; border:1px solid #475569; border-radius:8px; padding:8px 16px;
                            color:#e2e8f0; cursor:pointer; font-size:0.85em;">
                            选择文件
                        </button>
                    </div>
                </div>

                <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:20px;">
                    <button onclick="taskModal.close()"
                        style="background:#334155; border:none; border-radius:8px; padding:10px 20px;
                        color:#94a3b8; cursor:pointer;">关闭</button>
                    <button onclick="taskModal.save()"
                        style="background:#38bdf8; border:none; border-radius:8px; padding:10px 20px;
                        color:#000; font-weight:600; cursor:pointer;">保存</button>
                </div>
            </div>
        </div>

        <style>
            .encouragement-toast {
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%) translateY(-100px);
                background: linear-gradient(135deg, #38bdf8, #818cf8);
                color: #fff;
                padding: 12px 24px;
                border-radius: 12px;
                font-size: 0.95em;
                z-index: 2000;
                transition: transform 0.3s ease;
                display: flex;
                align-items: center;
                gap: 8px;
                box-shadow: 0 4px 20px rgba(56, 189, 248, 0.3);
            }
            .encouragement-toast.show {
                transform: translateX(-50%) translateY(0);
            }
            .toast-icon {
                font-size: 1.2em;
            }
        </style>`;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.modal = document.getElementById('task-detail-modal');

        document.getElementById('modal-file-input').addEventListener('change', (e) => {
            this.handleFileSelect(e);
        });
    }

    /**
     * 打开任务详情弹窗
     * @param {Object} task - 任务对象 { id, label, desc, deadline, dataKey, date }
     */
    async open(task) {
        this.currentTask = task;
        const data = await DataStore.get(task.dataKey);

        // 支持两种数据结构：按日期或直接存储
        let taskData = {};
        if (task.date && task.date !== 'current') {
            const dayData = data[task.date] || {};
            taskData = dayData[task.id] || {};
        } else {
            taskData = data[task.id] || {};
        }

        // 填充数据
        document.getElementById('modal-title').textContent = '任务详情';
        document.getElementById('modal-task-label').textContent = task.label;
        document.getElementById('modal-checkbox').checked = taskData.done || false;
        document.getElementById('modal-note').value = taskData.note || '';
        document.getElementById('modal-desc').textContent = task.desc || '';
        document.getElementById('modal-deadline').textContent = task.deadline || '';

        this.currentFiles = taskData.files || [];
        this.renderFiles();

        this.modal.style.display = 'flex';
    }

    /**
     * checkbox变化时的处理（不关闭弹窗）
     */
    onCheckboxChange() {
        // 不自动关闭弹窗，让用户继续操作
        const checkbox = document.getElementById('modal-checkbox');
        if (checkbox.checked) {
            showEncouragement();
        }
    }

    /**
     * 渲染附件列表
     */
    renderFiles() {
        const container = document.getElementById('modal-files');
        if (!this.currentFiles || this.currentFiles.length === 0) {
            container.innerHTML = '<p style="color:#64748b; font-size:0.8em;">暂无附件</p>';
            return;
        }

        container.innerHTML = this.currentFiles.map((file, idx) => `
            <div style="display:flex; align-items:center; gap:8px; padding:8px 10px;
                background:#0f172a; border-radius:6px; margin-bottom:4px;">
                <span style="color:#38bdf8; font-size:0.85em; flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${file.name}
                </span>
                <a href="${file.url}" target="_blank" style="color:#94a3b8; font-size:0.8em;">
                    查看
                </a>
                <button onclick="taskModal.removeFile(${idx})"
                    style="background:none; border:none; color:#f87171; cursor:pointer; font-size:0.8em; padding:2px 4px;">
                    删除
                </button>
            </div>
        `).join('');
    }

    /**
     * 处理文件选择
     */
    async handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        const result = await DataStore.upload(file);
        this.currentFiles.push({
            name: file.name,
            url: result.url || DataStore.getFileUrl(result.filename),
            filename: result.filename
        });

        this.renderFiles();
        e.target.value = '';
    }

    /**
     * 删除附件
     */
    removeFile(index) {
        this.currentFiles.splice(index, 1);
        this.renderFiles();
    }

    /**
     * 保存任务（不关闭弹窗）
     */
    async save() {
        const task = this.currentTask;
        if (!task) return;

        const data = await DataStore.get(task.dataKey);

        const taskData = {
            done: document.getElementById('modal-checkbox').checked,
            note: document.getElementById('modal-note').value,
            files: this.currentFiles || [],
            updated: new Date().toISOString()
        };

        // 支持两种数据结构
        if (task.date && task.date !== 'current') {
            if (!data[task.date]) data[task.date] = {};
            data[task.date][task.id] = taskData;
        } else {
            data[task.id] = taskData;
        }

        await DataStore.set(task.dataKey, data);

        // 显示保存成功提示
        this.showSaveSuccess();

        // 触发页面更新
        if (typeof onTaskUpdated === 'function') {
            onTaskUpdated(task);
        }
    }

    /**
     * 显示保存成功提示
     */
    showSaveSuccess() {
        const btn = this.modal.querySelector('button[onclick="taskModal.save()"]');
        const originalText = btn.textContent;
        btn.textContent = '已保存 ✓';
        btn.style.background = '#4ade80';
        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '#38bdf8';
        }, 1500);
    }

    /**
     * 关闭弹窗
     */
    close() {
        this.modal.style.display = 'none';
        this.currentTask = null;
    }
}

// 全局实例
const taskModal = new TaskDetailModal();

/**
 * 显示任务详情
 * @param {string} taskId - 任务ID
 * @param {string} taskLabel - 任务显示名称
 * @param {string} dataKey - 数据存储键名
 * @param {string} date - 日期
 * @param {string} desc - 任务描述
 * @param {string} deadline - 截止日期
 */
function showTaskDetail(taskId, taskLabel, dataKey, date, desc, deadline) {
    taskModal.open({
        id: taskId,
        label: taskLabel,
        dataKey: dataKey,
        date: date || 'current',
        desc: desc || '',
        deadline: deadline || ''
    });
}

/**
 * 通用UI更新函数
 */
function updateUI() {}

// 页面加载时检查服务器状态
document.addEventListener('DOMContentLoaded', async () => {
    const online = await DataStore.isOnline();
    if (!online) {
        console.warn('数据服务器未运行，使用localStorage作为备用');
        const tip = document.createElement('div');
        tip.innerHTML = `
            <div style="position:fixed; bottom:20px; right:20px; background:#fbbf24; color:#000;
                padding:10px 16px; border-radius:8px; font-size:0.85em; z-index:999; cursor:pointer;"
                onclick="this.parentElement.remove()">
                ⚠️ 数据服务器未运行，数据仅保存在浏览器中。运行 <code>python server.py</code> 启用持久化。
            </div>
        `;
        document.body.appendChild(tip);
    }
});
