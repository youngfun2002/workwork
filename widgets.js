/**
 * 综合工作台组件库
 * 包含：日历、TodoList、记事本、投递追踪、周总结
 */

// ==================== 日历组件（增强版） ====================
class CalendarWidget {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.currentDate = new Date();
    }

    async render() {
        await this.loadData();

        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDay = firstDay.getDay();
        const daysInMonth = lastDay.getDate();
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        let html = `
        <div class="cal-header">
            <button onclick="calendar.prevMonth()" class="cal-nav">&lt;</button>
            <span class="cal-title">${year}年${month + 1}月</span>
            <button onclick="calendar.nextMonth()" class="cal-nav">&gt;</button>
            <button onclick="calendar.goToday()" class="cal-today-btn">今天</button>
        </div>
        <div class="cal-weekdays">
            <span>日</span><span>一</span><span>二</span><span>三</span>
            <span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid">`;

        // 上月空白
        for (let i = 0; i < startDay; i++) {
            html += '<div class="cal-cell empty"></div>';
        }

        // 日期
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            const tasks = this.getTasksForDate(dateStr);

            // 排序：未完成在前
            tasks.sort((a, b) => {
                if (a.done === b.done) return 0;
                return a.done ? 1 : -1;
            });

            let cellClass = 'cal-cell';
            if (isToday) cellClass += ' today';

            // 打卡状态圆点
            const dailyStatus = this.getDailyStatus(dateStr);

            html += `<div class="${cellClass}" data-date="${dateStr}"
                onclick="calendar.showDayDetail('${dateStr}')"
                ondragover="calendar.handleDragOver(event)"
                ondragleave="calendar.handleDragLeave(event)"
                ondrop="calendar.handleDrop(event, '${dateStr}')">
                <div class="cal-day-header">
                    <span class="cal-day-num">${day}</span>
                    <span class="cal-status-dot ${dailyStatus}"></span>
                </div>
                <div class="cal-tasks">`;

            // 显示前3条任务（未完成优先）
            tasks.slice(0, 3).forEach(task => {
                const color = this.getTaskColor(task);
                const emoji = this.getPriorityEmoji(task);
                html += `<div class="cal-task-item" style="background:${color}"
                    draggable="true"
                    ondragstart="calendar.handleDragStart(event, '${task.id}', '${task.source}')"
                    onmouseenter="calendar.showTooltip(event, '${task.id}', '${task.source}')"
                    onmouseleave="calendar.hideTooltip()"
                    onclick="event.stopPropagation()">
                    ${emoji}${task.done ? '<s>' : ''}${this.escapeHtml(task.text).substring(0, 6)}${task.text.length > 6 ? '..' : ''}${task.done ? '</s>' : ''}
                </div>`;
            });

            if (tasks.length > 3) {
                html += `<div class="cal-more">+${tasks.length - 3}更多</div>`;
            }

            html += `</div></div>`;
        }

        html += '</div>';

        // 本月规划概览
        html += this.renderMonthPlan(year, month);

        // 本月打卡进度条
        html += this.renderMonthProgress(year, month);

        // Tooltip容器
        html += '<div id="cal-tooltip" class="cal-tooltip" style="display:none"></div>';

        this.container.innerHTML = html;
    }

    renderMonthPlan(year, month) {
        const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
        const planTasks = this.planTasks.filter(t => {
            if (!t.deadline) return false;
            return t.deadline.startsWith(monthKey);
        });

        if (planTasks.length === 0) return '';

        // 按日期分组
        const grouped = {};
        planTasks.forEach(t => {
            if (!grouped[t.deadline]) grouped[t.deadline] = [];
            grouped[t.deadline].push(t);
        });

        let html = '<div class="cal-month-plan">';
        html += '<div class="cal-month-plan-title">📅 本月规划概览</div>';

        const dates = Object.keys(grouped).sort();
        dates.forEach(date => {
            const tasks = grouped[date];
            const dateObj = new Date(date + 'T00:00:00');
            const isPast = dateObj < new Date(new Date().toISOString().split('T')[0] + 'T00:00:00');

            html += `<div class="cal-plan-date ${isPast ? 'past' : ''}">
                <span class="cal-plan-date-label">${date.substring(5)}</span>
                <div class="cal-plan-tasks">`;

            tasks.forEach(t => {
                html += `<div class="cal-plan-task ${t.done ? 'done' : ''}">
                    <span class="cal-plan-check">${t.done ? '✅' : '⬜'}</span>
                    <span>${this.escapeHtml(t.text)}</span>
                </div>`;
            });

            html += '</div></div>';
        });

        html += '</div>';
        return html;
    }

    renderMonthProgress(year, month) {
        const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
        const today = new Date();
        const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        // 统计本月打卡天数
        let doneDays = 0;
        let workDays = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${monthKey}-${String(d).padStart(2, '0')}`;
            const dateObj = new Date(year, month, d);
            const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;

            if (!isWeekend) {
                workDays++;
                if (isCurrentMonth && d > today.getDate()) break;
                const daily = this.dailyCheckData[dateStr];
                if (daily) {
                    const core = [daily['core-lc'], daily['core-ml'], daily['core-sqlcpp']];
                    if (core.some(v => v && v.done)) doneDays++;
                }
            }
        }

        const pct = workDays > 0 ? Math.round(doneDays / workDays * 100) : 0;

        return `<div class="cal-month-progress">
            <div class="cal-month-progress-label">📊 本月工作日打卡率：${doneDays}/${workDays}（${pct}%）</div>
            <div class="cal-month-progress-bar"><div class="cal-month-progress-fill" style="width:${pct}%"></div></div>
        </div>`;
    }

    async loadData() {
        this.allTasks = [];
        this.planTasks = [];

        // 加载TodoList
        const todoData = await DataStore.get('todo-list');
        const todos = todoData.todos || [];
        todos.forEach(t => {
            const task = {
                id: t.id,
                text: t.text,
                date: t.deadline,
                priority: t.priority || 'normal',
                category: t.category || 'other',
                done: t.done,
                source: 'todo',
                subtasks: t.subtasks || []
            };
            if (t.deadline) {
                this.allTasks.push(task);
                this.planTasks.push(task);
            }
        });

        // 加载每日打卡
        const dailyData = await DataStore.get('daily-check');
        this.dailyCheckData = dailyData;
        Object.entries(dailyData).forEach(([date, tasks]) => {
            Object.entries(tasks).forEach(([id, data]) => {
                if (data && typeof data === 'object' && 'done' in data) {
                    this.allTasks.push({
                        id: id,
                        text: this.getTaskName(id),
                        date: date,
                        priority: 'normal',
                        category: 'daily',
                        done: data.done,
                        source: 'daily'
                    });
                }
            });
        });

        // 加载月度计划（从localStorage读取）
        const planMonths = [
            { key: 'plan-2026-05', label: '5月' },
            { key: 'plan-2026-06', label: '6月' },
            { key: 'plan-2026-07', label: '7月' },
            { key: 'plan-2026-08', label: '8月' },
            { key: 'plan-2026-09-10', label: '9-10月' },
            { key: 'plan-2026-11-12', label: '11-12月' },
            { key: 'plan-2027-01-03', label: '1-3月' },
            { key: 'plan-2027-04-06', label: '4-6月' }
        ];

        for (const month of planMonths) {
            const data = await DataStore.get(month.key);
            Object.entries(data).forEach(([id, taskData]) => {
                if (taskData && typeof taskData === 'object' && 'done' in taskData) {
                    // 尝试从id中提取日期信息
                    const deadline = taskData.deadline || null;
                    const task = {
                        id: id,
                        text: this.getPlanTaskName(id),
                        date: deadline,
                        priority: 'normal',
                        category: 'plan',
                        done: taskData.done,
                        source: month.key
                    };
                    if (deadline) {
                        this.allTasks.push(task);
                        this.planTasks.push(task);
                    }
                }
            });
        }

        // 加载手动添加的日历事件
        const calData = await DataStore.get('calendar-events');
        const events = calData.events || [];
        events.forEach(e => {
            this.allTasks.push({
                id: e.id,
                text: e.text,
                date: e.date,
                priority: e.priority || 'normal',
                category: 'event',
                done: e.done || false,
                source: 'calendar'
            });
        });
    }

    getTaskName(id) {
        const names = {
            'core-lc': 'LeetCode 1题',
            'core-ml': 'ML知识点复习',
            'core-sqlcpp': 'SQL/C++学习',
            'extra-industry': 'AI资讯浏览',
            'extra-git': 'Git提交',
            'extra-paper': '论文推进'
        };
        return names[id] || id;
    }

    getPlanTaskName(id) {
        // 从plan的data-id提取可读名称
        const prefixes = {
            'resume-': '简历',
            'company-': '公司调研',
            'lc-': 'LeetCode',
            'sql-': 'SQL',
            'cpp-': 'C++',
            'ml-': 'ML知识',
            'habit-': '习惯养成'
        };
        for (const [prefix, name] of Object.entries(prefixes)) {
            if (id.startsWith(prefix)) return name + '任务';
        }
        return id;
    }

    getTasksForDate(dateStr) {
        return this.allTasks.filter(t => t.date === dateStr);
    }

    getDailyStatus(dateStr) {
        const daily = this.dailyCheckData[dateStr];
        if (!daily) return '';
        const core = [daily['core-lc'], daily['core-ml'], daily['core-sqlcpp']];
        const doneCount = core.filter(v => v && v.done).length;
        if (doneCount === 3) return 'all-done';
        if (doneCount > 0) return 'partial';
        return '';
    }

    getTaskColor(task) {
        if (task.done) return '#4ade80';
        if (task.category === 'interview' || task.priority === 'urgent') return '#f87171';
        if (task.priority === 'important') return '#fbbf24';
        if (task.category === 'event') return '#a78bfa';
        return '#38bdf8';
    }

    showDayDetail(dateStr) {
        const tasks = this.getTasksForDate(dateStr);
        // 未完成在前
        tasks.sort((a, b) => {
            if (a.done === b.done) return 0;
            return a.done ? 1 : -1;
        });

        let html = `<div class="day-detail-popup">
            <div class="day-detail-header">
                <span>${dateStr}</span>
                <button onclick="calendar.hideDayDetail()" class="day-detail-close">&times;</button>
            </div>
            <div class="day-detail-tasks">`;

        if (tasks.length === 0) {
            html += '<p style="color:#94a3b8;text-align:center;padding:20px;">暂无任务</p>';
        } else {
            tasks.forEach(task => {
                const color = this.getTaskColor(task);
                html += `<div class="day-detail-task">
                    <span class="task-color" style="background:${color}"></span>
                    <span class="task-text ${task.done ? 'done' : ''}">${this.escapeHtml(task.text)}</span>
                </div>`;
            });
        }

        html += `</div>
            <div class="day-detail-actions">
                <button onclick="todo.openAddForDate('${dateStr}')" class="day-add-btn">+ 添加任务</button>
                <button onclick="calendar.addEvent('${dateStr}')" class="day-add-btn event">+ 添加日历事件</button>
            </div>
        </div>`;

        // 显示弹窗
        const existing = document.getElementById('day-detail-popup');
        if (existing) existing.remove();

        const popup = document.createElement('div');
        popup.id = 'day-detail-popup';
        popup.innerHTML = html;
        popup.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1001;';
        document.body.appendChild(popup);
    }

    hideDayDetail() {
        const popup = document.getElementById('day-detail-popup');
        if (popup) popup.remove();
    }

    // 添加日历事件
    addEvent(dateStr) {
        const text = prompt('输入事件内容：');
        if (!text) return;

        const priority = prompt('优先级（normal/important/urgent）：', 'normal');

        this.saveEvent(dateStr, text, priority || 'normal');
    }

    async saveEvent(dateStr, text, priority) {
        const data = await DataStore.get('calendar-events');
        const events = data.events || [];

        events.push({
            id: 'cal-' + Date.now(),
            date: dateStr,
            text: text,
            priority: priority,
            done: false,
            created: new Date().toISOString()
        });

        data.events = events;
        await DataStore.set('calendar-events', data);

        // 同步到TodoList
        const todoData = await DataStore.get('todo-list');
        const todos = todoData.todos || [];
        todos.push({
            id: 'cal-' + Date.now(),
            text: text,
            deadline: dateStr,
            priority: priority,
            category: 'event',
            done: false,
            created: new Date().toISOString(),
            subtasks: []
        });
        todoData.todos = todos;
        await DataStore.set('todo-list', todoData);

        this.hideDayDetail();
        await this.render();
        if (typeof todo !== 'undefined') todo.render();
    }

    // 拖拽相关
    handleDragStart(event, taskId, source) {
        this.draggedTask = { id: taskId, source: source };
        event.dataTransfer.effectAllowed = 'move';
        event.target.style.opacity = '0.5';
    }

    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        event.currentTarget.classList.add('drag-over');
    }

    handleDragLeave(event) {
        event.currentTarget.classList.remove('drag-over');
    }

    async handleDrop(event, dateStr) {
        event.preventDefault();
        event.currentTarget.classList.remove('drag-over');
        if (!this.draggedTask) return;

        if (this.draggedTask.source === 'todo' || this.draggedTask.source === 'calendar') {
            const data = await DataStore.get('todo-list');
            const todos = data.todos || [];
            const todo = todos.find(t => t.id === this.draggedTask.id);
            if (todo) {
                todo.deadline = dateStr;
                await DataStore.set('todo-list', data);
            }

            // 同步到日历事件
            const calData = await DataStore.get('calendar-events');
            const events = calData.events || [];
            const event = events.find(e => e.id === this.draggedTask.id);
            if (event) {
                event.date = dateStr;
                await DataStore.set('calendar-events', calData);
            }
        }

        this.draggedTask = null;
        await this.render();
        if (typeof todo !== 'undefined') todo.render();
    }

    // Tooltip
    showTooltip(event, taskId, source) {
        const task = this.allTasks.find(t => t.id === taskId && t.source === source);
        if (!task) return;

        const tooltip = document.getElementById('cal-tooltip');
        let html = `<div class="tooltip-title">${this.escapeHtml(task.text)}</div>`;
        html += `<div class="tooltip-meta">优先级: ${this.getPriorityLabel(task.priority)}</div>`;
        if (task.subtasks && task.subtasks.length > 0) {
            html += '<div class="tooltip-subtasks">';
            task.subtasks.forEach(st => {
                html += `<div class="tooltip-subtask">${st.done ? '✅' : '⬜'} ${this.escapeHtml(st.text)}</div>`;
            });
            html += '</div>';
        }

        tooltip.innerHTML = html;
        tooltip.style.display = 'block';
        tooltip.style.left = event.pageX + 10 + 'px';
        tooltip.style.top = event.pageY + 10 + 'px';
    }

    hideTooltip() {
        const tooltip = document.getElementById('cal-tooltip');
        if (tooltip) tooltip.style.display = 'none';
    }

    getPriorityLabel(priority) {
        const labels = { urgent: '紧急', important: '重要', normal: '普通' };
        return labels[priority] || '普通';
    }

    getPriorityEmoji(task) {
        if (task.done) return '✅';
        if (task.priority === 'urgent') return '🔴';
        if (task.priority === 'important') return '🟡';
        return '🔵';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    prevMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.render();
    }

    nextMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.render();
    }

    goToday() {
        this.currentDate = new Date();
        this.render();
    }
}

// ==================== TodoList组件 ====================
class TodoWidget {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.currentView = 'today';
        this.dataKey = 'todo-list';
    }

    async render() {
        const data = await DataStore.get(this.dataKey);
        const todos = data.todos || [];

        let html = `
        <div class="todo-header">
            <div class="todo-views">
                <button class="todo-view-btn ${this.currentView === 'today' ? 'active' : ''}" onclick="todo.switchView('today')">今天</button>
                <button class="todo-view-btn ${this.currentView === 'week' ? 'active' : ''}" onclick="todo.switchView('week')">本周</button>
                <button class="todo-view-btn ${this.currentView === 'all' ? 'active' : ''}" onclick="todo.switchView('all')">全部</button>
            </div>
            <button onclick="todo.openAdd()" class="todo-add-btn">+ 新任务</button>
        </div>
        <div class="todo-search-row">
            <input type="text" id="todo-search" placeholder="搜索任务..." oninput="todo.onSearch(this.value)" class="todo-search-input">
        </div>
        <div class="todo-list">`;

        const filtered = this.filterTodos(todos);
        const grouped = this.groupByCategory(filtered);

        if (filtered.length === 0) {
            html += '<div class="todo-empty">暂无任务，点击上方"+ 新任务"添加</div>';
        } else {
            Object.entries(grouped).forEach(([category, items]) => {
                html += `<div class="todo-category-header">${this.getCategoryLabel(category)} (${items.length})</div>`;
                items.forEach(t => {
                    html += this.renderTodoItem(t);
                });
            });
        }

        html += '</div>';
        this.container.innerHTML = html;
    }

    renderTodoItem(t) {
        const isOverdue = t.deadline && !t.done && new Date(t.deadline) < new Date(new Date().toISOString().split('T')[0]);
        const subtasksDone = (t.subtasks || []).filter(s => s.done).length;
        const subtasksTotal = (t.subtasks || []).length;

        let html = `<div class="todo-item ${t.done ? 'done' : ''} ${isOverdue ? 'overdue' : ''}" data-id="${t.id}">
            <input type="checkbox" ${t.done ? 'checked' : ''} onchange="todo.toggle('${t.id}')" onclick="event.stopPropagation()">
            <div class="todo-content" onclick="todo.openEdit('${t.id}')">
                <div class="todo-text">${this.escapeHtml(t.text)}</div>
                <div class="todo-meta">
                    ${t.deadline ? `<span class="todo-deadline ${isOverdue ? 'overdue' : ''}">📅 ${t.deadline}</span>` : ''}
                    <span class="todo-priority priority-${t.priority || 'normal'}">${this.getPriorityLabel(t.priority)}</span>
                    ${subtasksTotal > 0 ? `<span class="todo-subtask-count">📋 ${subtasksDone}/${subtasksTotal}</span>` : ''}
                </div>
            </div>
            <button onclick="todo.remove('${t.id}')" class="todo-remove-btn">&times;</button>
        </div>`;

        // 子任务展开
        if (t.subtasks && t.subtasks.length > 0 && !t.done) {
            html += '<div class="todo-subtasks">';
            t.subtasks.forEach(st => {
                html += `<div class="todo-subtask">
                    <input type="checkbox" ${st.done ? 'checked' : ''} onchange="todo.toggleSubtask('${t.id}', '${st.id}')" onclick="event.stopPropagation()">
                    <span class="subtask-text ${st.done ? 'done' : ''}">${this.escapeHtml(st.text)}</span>
                </div>`;
            });
            html += '</div>';
        }

        return html;
    }

    filterTodos(todos) {
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        let filtered;
        switch (this.currentView) {
            case 'today':
                filtered = todos.filter(t => !t.done && (t.deadline === today || t.priority === 'urgent'));
                break;
            case 'week':
                filtered = todos.filter(t => !t.done && t.deadline && t.deadline <= weekEnd);
                break;
            case 'all':
            default:
                filtered = todos;
        }

        if (this.searchQuery) {
            filtered = filtered.filter(t => t.text.toLowerCase().includes(this.searchQuery));
        }

        return filtered;
    }

    groupByCategory(todos) {
        const groups = {};
        todos.forEach(t => {
            const cat = t.category || 'other';
            if (!groups[cat]) groups[cat] = [];
            groups[cat].push(t);
        });
        return groups;
    }

    getCategoryLabel(category) {
        const labels = {
            interview: '面试准备',
            leetcode: '刷题',
            resume: '简历',
            paper: '论文',
            event: '日历事件',
            other: '其他'
        };
        return labels[category] || category;
    }

    getPriorityLabel(priority) {
        const labels = { urgent: '紧急', important: '重要', normal: '普通' };
        return labels[priority] || '普通';
    }

    switchView(view) {
        this.currentView = view;
        this.render();
    }

    onSearch(query) {
        this.searchQuery = query.toLowerCase();
        this.renderFiltered();
    }

    renderFiltered() {
        const data = DataStore.getSync ? null : null; // need async, so re-render
        DataStore.get(this.dataKey).then(data => {
            const todos = data.todos || [];
            const filtered = this.filterTodos(todos);
            const listEl = this.container.querySelector('.todo-list');
            if (!listEl) return;

            const grouped = this.groupByCategory(filtered);
            let html = '';

            if (filtered.length === 0) {
                html = '<div class="todo-empty">暂无匹配任务</div>';
            } else {
                Object.entries(grouped).forEach(([category, items]) => {
                    html += `<div class="todo-category-header">${this.getCategoryLabel(category)} (${items.length})</div>`;
                    items.forEach(t => {
                        html += this.renderTodoItem(t);
                    });
                });
            }
            listEl.innerHTML = html;
        });
    }

    openAdd(prefilledDate) {
        this.showModal(null, prefilledDate);
    }

    openAddForDate(dateStr) {
        this.openAdd(dateStr);
    }

    openEdit(id) {
        this.showModal(id);
    }

    showModal(editId, prefilledDate) {
        const existing = document.getElementById('todo-modal');
        if (existing) existing.remove();

        if (editId) {
            DataStore.get(this.dataKey).then(data => {
                const todo = (data.todos || []).find(t => t.id === editId);
                this.renderModal(todo, prefilledDate);
            });
        } else {
            this.renderModal(null, prefilledDate);
        }
    }

    async renderModal(todo, prefilledDate) {
        const isEdit = !!todo;
        const subtasks = todo?.subtasks || [];

        // 加载自定义分类
        const customCatData = await DataStore.get('custom-categories');
        const customCats = customCatData.categories || [];
        const defaultCats = [
            { value: 'interview', label: '面试准备' },
            { value: 'leetcode', label: '刷题' },
            { value: 'resume', label: '简历' },
            { value: 'paper', label: '论文' },
            { value: 'event', label: '日历事件' },
            { value: 'other', label: '其他' }
        ];
        const allCats = [...defaultCats, ...customCats.map(c => ({ value: c, label: c }))];

        const catOptions = allCats.map(c =>
            `<option value="${c.value}" ${todo?.category === c.value ? 'selected' : ''}>${c.label}</option>`
        ).join('');

        const html = `
        <div id="todo-modal" class="todo-modal-overlay" onclick="if(event.target===this)todo.closeModal()">
            <div class="todo-modal">
                <div class="todo-modal-header">
                    <h3>${isEdit ? '编辑任务' : '新建任务'}</h3>
                    <button onclick="todo.closeModal()" class="modal-close">&times;</button>
                </div>
                <div class="todo-modal-body">
                    <div class="form-group">
                        <label>任务内容 *</label>
                        <input type="text" id="todo-text" value="${isEdit ? this.escapeHtml(todo.text) : ''}" placeholder="输入任务内容...">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>截止日期</label>
                            <div class="custom-date-picker" id="date-picker-wrapper">
                                <input type="text" id="todo-deadline" value="${isEdit ? (todo.deadline || '') : (prefilledDate || '')}" placeholder="点击选择日期" readonly>
                                <div class="date-picker-dropdown" id="date-picker-dropdown"></div>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>优先级</label>
                            <select id="todo-priority">
                                <option value="normal" ${todo?.priority === 'normal' ? 'selected' : ''}>🔵 普通</option>
                                <option value="important" ${todo?.priority === 'important' ? 'selected' : ''}>🟡 重要</option>
                                <option value="urgent" ${todo?.priority === 'urgent' ? 'selected' : ''}>🔴 紧急</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>分类</label>
                            <select id="todo-category" onchange="todo.onCategoryChange(this)">
                                ${catOptions}
                                <option value="__add_new__">+ 添加分类</option>
                            </select>
                            <div id="new-category-row" style="display:none;margin-top:6px;">
                                <input type="text" id="new-category-input" placeholder="输入新分类名称">
                                <button onclick="todo.saveNewCategory()" class="add-subtask-btn" style="margin-top:4px;">确认添加</button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>提醒</label>
                            <select id="todo-reminder">
                                <option value="" ${!todo?.reminder ? 'selected' : ''}>不提醒</option>
                                <option value="at-time" ${todo?.reminder === 'at-time' ? 'selected' : ''}>截止时</option>
                                <option value="1h-before" ${todo?.reminder === '1h-before' ? 'selected' : ''}>提前1小时</option>
                                <option value="1d-before" ${todo?.reminder === '1d-before' ? 'selected' : ''}>提前1天</option>
                                <option value="3d-before" ${todo?.reminder === '3d-before' ? 'selected' : ''}>提前3天</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>子任务</label>
                        <div id="subtask-list">
                            ${subtasks.map((st, i) => `
                                <div class="subtask-input-row">
                                    <input type="text" class="subtask-input" value="${this.escapeHtml(st.text)}" placeholder="子任务内容">
                                    <button onclick="todo.removeSubtaskInput(${i})" class="subtask-remove">&times;</button>
                                </div>
                            `).join('')}
                        </div>
                        <button onclick="todo.addSubtaskInput()" class="add-subtask-btn">+ 添加子任务</button>
                    </div>
                </div>
                <div class="todo-modal-footer">
                    <button onclick="todo.closeModal()" class="btn-cancel">取消</button>
                    <button onclick="todo.save('${isEdit ? todo.id : ''}')" class="btn-save">${isEdit ? '保存' : '创建'}</button>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', html);
        this.initDatePicker();
    }

    onCategoryChange(select) {
        const row = document.getElementById('new-category-row');
        if (select.value === '__add_new__') {
            row.style.display = 'block';
            document.getElementById('new-category-input').focus();
        } else {
            row.style.display = 'none';
        }
    }

    async saveNewCategory() {
        const input = document.getElementById('new-category-input');
        const name = input.value.trim();
        if (!name) return;

        const data = await DataStore.get('custom-categories');
        const cats = data.categories || [];
        if (cats.includes(name)) { alert('该分类已存在'); return; }

        cats.push(name);
        data.categories = cats;
        await DataStore.set('custom-categories', data);

        // 添加到 select 并选中
        const select = document.getElementById('todo-category');
        const addOpt = select.querySelector('option[value="__add_new__"]');
        const newOpt = document.createElement('option');
        newOpt.value = name;
        newOpt.textContent = name;
        newOpt.selected = true;
        select.insertBefore(newOpt, addOpt);

        document.getElementById('new-category-row').style.display = 'none';
    }

    initDatePicker() {
        const input = document.getElementById('todo-deadline');
        const dropdown = document.getElementById('date-picker-dropdown');
        if (!input || !dropdown) return;

        input.addEventListener('click', () => {
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
            this.renderCalendarPicker(input.value);
        });

        // 点击外部关闭
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.custom-date-picker')) {
                dropdown.style.display = 'none';
            }
        });
    }

    renderCalendarPicker(currentDateStr) {
        const dropdown = document.getElementById('date-picker-dropdown');
        const now = new Date();
        let viewDate = currentDateStr ? new Date(currentDateStr + 'T00:00:00') : new Date();

        const render = () => {
            const year = viewDate.getFullYear();
            const month = viewDate.getMonth();
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const todayStr = now.toISOString().split('T')[0];
            const selected = document.getElementById('todo-deadline').value;

            let html = `<div class="dp-header">
                <button class="dp-nav" onclick="event.stopPropagation(); todo.dpPrev()">&lt;</button>
                <span class="dp-title">${year}年${month + 1}月</span>
                <button class="dp-nav" onclick="event.stopPropagation(); todo.dpNext()">&gt;</button>
            </div>
            <div class="dp-weekdays">
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
            </div>
            <div class="dp-grid">`;

            for (let i = 0; i < firstDay; i++) html += '<div class="dp-cell empty"></div>';
            for (let d = 1; d <= daysInMonth; d++) {
                const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                let cls = 'dp-cell';
                if (ds === todayStr) cls += ' today';
                if (ds === selected) cls += ' selected';
                html += `<div class="${cls}" onclick="event.stopPropagation(); todo.dpSelect('${ds}')">${d}</div>`;
            }
            html += '</div>';
            html += `<div class="dp-actions">
                <button onclick="event.stopPropagation(); todo.dpSelect('')" class="dp-clear">清除</button>
                <button onclick="event.stopPropagation(); todo.dpSelect('${todayStr}')" class="dp-today">今天</button>
            </div>`;

            dropdown.innerHTML = html;
            this._viewDate = viewDate;
        };

        this._viewDate = viewDate;
        render();
        this._dpRender = render;
    }

    dpPrev() {
        this._viewDate.setMonth(this._viewDate.getMonth() - 1);
        this._dpRender();
    }

    dpNext() {
        this._viewDate.setMonth(this._viewDate.getMonth() + 1);
        this._dpRender();
    }

    dpSelect(dateStr) {
        document.getElementById('todo-deadline').value = dateStr;
        document.getElementById('date-picker-dropdown').style.display = 'none';
    }

    addSubtaskInput() {
        const list = document.getElementById('subtask-list');
        const row = document.createElement('div');
        row.className = 'subtask-input-row';
        row.innerHTML = `
            <input type="text" class="subtask-input" placeholder="子任务内容">
            <button onclick="todo.removeSubtaskInput(this)" class="subtask-remove">&times;</button>
        `;
        list.appendChild(row);
    }

    removeSubtaskInput(el) {
        if (typeof el === 'number') {
            const rows = document.querySelectorAll('.subtask-input-row');
            if (rows[el]) rows[el].remove();
        } else {
            el.closest('.subtask-input-row').remove();
        }
    }

    async save(editId) {
        const text = document.getElementById('todo-text').value.trim();
        if (!text) { alert('请输入任务内容'); return; }

        const data = await DataStore.get(this.dataKey);
        const todos = data.todos || [];

        const subtaskInputs = document.querySelectorAll('.subtask-input');
        const subtasks = Array.from(subtaskInputs).map((input, i) => ({
            id: Date.now().toString() + '-' + i,
            text: input.value.trim(),
            done: false
        })).filter(st => st.text);

        const todoData = {
            text,
            deadline: document.getElementById('todo-deadline').value || null,
            priority: document.getElementById('todo-priority').value,
            category: document.getElementById('todo-category').value,
            reminder: document.getElementById('todo-reminder').value || null,
            subtasks,
            updated: new Date().toISOString()
        };

        if (editId) {
            const idx = todos.findIndex(t => t.id === editId);
            if (idx !== -1) {
                todoData.done = todos[idx].done;
                todoData.created = todos[idx].created;
                todoData.id = editId;
                todos[idx] = todoData;
            }
        } else {
            todoData.id = Date.now().toString();
            todoData.done = false;
            todoData.created = new Date().toISOString();
            todos.unshift(todoData);
        }

        data.todos = todos;
        await DataStore.set(this.dataKey, data);

        // 同步到日历事件
        await this.syncToCalendar(todoData);

        this.closeModal();
        this.render();
        if (typeof calendar !== 'undefined') calendar.render();
    }

    async syncToCalendar(todoData) {
        if (!todoData.deadline) return;

        const calData = await DataStore.get('calendar-events');
        const events = calData.events || [];

        const existingIdx = events.findIndex(e => e.id === todoData.id);
        const calEvent = {
            id: todoData.id,
            date: todoData.deadline,
            text: todoData.text,
            priority: todoData.priority,
            done: todoData.done,
            created: todoData.created
        };

        if (existingIdx !== -1) {
            events[existingIdx] = calEvent;
        } else {
            events.push(calEvent);
        }

        calData.events = events;
        await DataStore.set('calendar-events', calData);
    }

    async toggle(id) {
        const data = await DataStore.get(this.dataKey);
        const todos = data.todos || [];
        const todo = todos.find(t => t.id === id);
        if (todo) {
            todo.done = !todo.done;
            if (todo.done) showEncouragement();
            data.todos = todos;
            await DataStore.set(this.dataKey, data);

            // 同步到日历
            await this.syncToCalendar(todo);

            this.render();
            if (typeof calendar !== 'undefined') calendar.render();
        }
    }

    async toggleSubtask(todoId, subtaskId) {
        const data = await DataStore.get(this.dataKey);
        const todos = data.todos || [];
        const todo = todos.find(t => t.id === todoId);
        if (todo && todo.subtasks) {
            const subtask = todo.subtasks.find(s => s.id === subtaskId);
            if (subtask) {
                subtask.done = !subtask.done;
                data.todos = todos;
                await DataStore.set(this.dataKey, data);
                this.render();
            }
        }
    }

    async remove(id) {
        if (!confirm('确定删除此任务？')) return;
        const data = await DataStore.get(this.dataKey);
        data.todos = (data.todos || []).filter(t => t.id !== id);
        await DataStore.set(this.dataKey, data);

        // 同步删除日历事件
        const calData = await DataStore.get('calendar-events');
        calData.events = (calData.events || []).filter(e => e.id !== id);
        await DataStore.set('calendar-events', calData);

        this.render();
        if (typeof calendar !== 'undefined') calendar.render();
    }

    closeModal() {
        const modal = document.getElementById('todo-modal');
        if (modal) modal.remove();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ==================== 记事本组件 ====================
class JournalWidget {
    constructor() {
        this.dataKey = 'journal';
    }

    getButton() {
        return `<button onclick="journal.open()" class="journal-btn" title="每日笔记">📝</button>`;
    }

    async open() {
        const data = await DataStore.get(this.dataKey);
        const entries = data.entries || [];
        const today = new Date().toISOString().split('T')[0];
        const todayEntry = entries.find(e => e.date === today) || { date: today, content: '' };

        const existing = document.getElementById('journal-modal');
        if (existing) existing.remove();

        const html = `
        <div id="journal-modal" class="journal-overlay" onclick="if(event.target===this)journal.close()">
            <div class="journal-modal">
                <div class="journal-header">
                    <h3>📝 记事本</h3>
                    <button onclick="journal.close()" class="modal-close">&times;</button>
                </div>
                <div class="journal-body">
                    <div class="journal-date-nav">
                        <button onclick="journal.prevDay()">&lt;</button>
                        <span id="journal-date">${today}</span>
                        <button onclick="journal.nextDay()">&gt;</button>
                    </div>
                    <textarea id="journal-content" placeholder="记录今天做了什么、收获、问题...">${todayEntry.content}</textarea>
                </div>
                <div class="journal-footer">
                    <button onclick="journal.save()" class="btn-save">保存</button>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', html);
        this.currentDate = today;
    }

    async save() {
        const content = document.getElementById('journal-content').value;
        const data = await DataStore.get(this.dataKey);
        const entries = data.entries || [];

        const idx = entries.findIndex(e => e.date === this.currentDate);
        if (idx !== -1) {
            entries[idx].content = content;
            entries[idx].updated = new Date().toISOString();
        } else {
            entries.push({
                date: this.currentDate,
                content: content,
                created: new Date().toISOString(),
                updated: new Date().toISOString()
            });
        }

        data.entries = entries;
        await DataStore.set(this.dataKey, data);
        alert('已保存');
    }

    async prevDay() {
        const d = new Date(this.currentDate);
        d.setDate(d.getDate() - 1);
        this.currentDate = d.toISOString().split('T')[0];
        await this.loadEntry();
    }

    async nextDay() {
        const d = new Date(this.currentDate);
        d.setDate(d.getDate() + 1);
        this.currentDate = d.toISOString().split('T')[0];
        await this.loadEntry();
    }

    async loadEntry() {
        const data = await DataStore.get(this.dataKey);
        const entries = data.entries || [];
        const entry = entries.find(e => e.date === this.currentDate);

        document.getElementById('journal-date').textContent = this.currentDate;
        document.getElementById('journal-content').value = entry ? entry.content : '';
    }

    close() {
        const modal = document.getElementById('journal-modal');
        if (modal) modal.remove();
    }
}

// ==================== 投递追踪组件 ====================
class ApplicationTracker {
    constructor() {
        this.dataKey = 'applications';
    }

    getButton() {
        return `<button onclick="tracker.open()" class="tracker-btn" title="投递状态追踪">📮</button>`;
    }

    async open() {
        const data = await DataStore.get(this.dataKey);
        const apps = data.applications || [];

        const existing = document.getElementById('tracker-modal');
        if (existing) existing.remove();

        const stages = ['网申', '笔试', '一面', '二面', '三面', 'HR面', 'offer', '已拒', '已放弃'];

        let html = `
        <div id="tracker-modal" class="tracker-overlay" onclick="if(event.target===this)tracker.close()">
            <div class="tracker-modal">
                <div class="tracker-header">
                    <h3>📮 投递状态追踪</h3>
                    <button onclick="tracker.close()" class="modal-close">&times;</button>
                </div>
                <div class="tracker-body">
                    <div class="tracker-stats">
                        <div class="tracker-stat"><span class="stat-num">${apps.length}</span><span class="stat-label">总投递</span></div>
                        <div class="tracker-stat"><span class="stat-num">${apps.filter(a => ['一面','二面','三面','HR面'].includes(a.stage)).length}</span><span class="stat-label">面试中</span></div>
                        <div class="tracker-stat"><span class="stat-num">${apps.filter(a => a.stage === 'offer').length}</span><span class="stat-label">Offer</span></div>
                    </div>
                    <button onclick="tracker.addApp()" class="tracker-add-btn">+ 添加投递</button>
                    <div class="tracker-list">`;

        if (apps.length === 0) {
            html += '<div class="tracker-empty">暂无投递记录</div>';
        } else {
            // 按投递日期倒序
            apps.sort((a, b) => b.date.localeCompare(a.date));
            apps.forEach(app => {
                const stageColor = this.getStageColor(app.stage);
                html += `<div class="tracker-item">
                    <div class="tracker-item-main">
                        <span class="tracker-company">${this.escapeHtml(app.company)}</span>
                        <span class="tracker-position">${this.escapeHtml(app.position)}</span>
                        <span class="tracker-stage" style="background:${stageColor}">${app.stage}</span>
                    </div>
                    <div class="tracker-item-meta">
                        <span>📅 ${app.date}</span>
                        ${app.note ? `<span>📝 ${this.escapeHtml(app.note).substring(0, 20)}</span>` : ''}
                    </div>
                    <div class="tracker-item-actions">
                        <select onchange="tracker.updateStage('${app.id}', this.value)">
                            ${stages.map(s => `<option value="${s}" ${app.stage === s ? 'selected' : ''}>${s}</option>`).join('')}
                        </select>
                        <button onclick="tracker.editNote('${app.id}')" class="tracker-note-btn">📝</button>
                        <button onclick="tracker.removeApp('${app.id}')" class="tracker-remove-btn">&times;</button>
                    </div>
                </div>`;
            });
        }

        html += `</div></div></div></div>`;

        document.body.insertAdjacentHTML('beforeend', html);
    }

    getStageColor(stage) {
        const colors = {
            '网申': '#64748b', '笔试': '#38bdf8', '一面': '#fbbf24',
            '二面': '#fb923c', '三面': '#f472b6', 'HR面': '#a78bfa',
            'offer': '#4ade80', '已拒': '#f87171', '已放弃': '#64748b'
        };
        return colors[stage] || '#64748b';
    }

    async addApp() {
        const company = prompt('公司名称：');
        if (!company) return;
        const position = prompt('岗位名称：');
        if (!position) return;
        const date = prompt('投递日期（YYYY-MM-DD）：', new Date().toISOString().split('T')[0]);

        const data = await DataStore.get(this.dataKey);
        const apps = data.applications || [];

        apps.push({
            id: 'app-' + Date.now(),
            company,
            position,
            date: date || new Date().toISOString().split('T')[0],
            stage: '网申',
            note: '',
            created: new Date().toISOString()
        });

        data.applications = apps;
        await DataStore.set(this.dataKey, data);
        this.close();
        this.open();
    }

    async updateStage(id, stage) {
        const data = await DataStore.get(this.dataKey);
        const apps = data.applications || [];
        const app = apps.find(a => a.id === id);
        if (app) {
            app.stage = stage;
            app.updated = new Date().toISOString();
            data.applications = apps;
            await DataStore.set(this.dataKey, data);
        }
    }

    async editNote(id) {
        const data = await DataStore.get(this.dataKey);
        const apps = data.applications || [];
        const app = apps.find(a => a.id === id);
        if (app) {
            const note = prompt('备注：', app.note || '');
            if (note !== null) {
                app.note = note;
                data.applications = apps;
                await DataStore.set(this.dataKey, data);
                this.close();
                this.open();
            }
        }
    }

    async removeApp(id) {
        if (!confirm('确定删除此投递记录？')) return;
        const data = await DataStore.get(this.dataKey);
        data.applications = (data.applications || []).filter(a => a.id !== id);
        await DataStore.set(this.dataKey, data);
        this.close();
        this.open();
    }

    close() {
        const modal = document.getElementById('tracker-modal');
        if (modal) modal.remove();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ==================== 周总结组件 ====================
class WeeklySummary {
    constructor() {
        this.dataKey = 'weekly-summary';
    }

    getButton() {
        return `<button onclick="weekly.open()" class="weekly-btn" title="每周总结回顾">📊</button>`;
    }

    async open() {
        const today = new Date();
        const weekStart = this.getWeekStart(today);
        const weekEnd = this.getWeekEnd(today);
        const weekKey = weekStart;

        const data = await DataStore.get(this.dataKey);
        const summaries = data.summaries || [];
        let summary = summaries.find(s => s.week === weekKey);

        // 自动生成
        if (!summary) {
            summary = await this.generateSummary(weekStart, weekEnd);
        }

        const existing = document.getElementById('weekly-modal');
        if (existing) existing.remove();

        const html = `
        <div id="weekly-modal" class="weekly-overlay" onclick="if(event.target===this)weekly.close()">
            <div class="weekly-modal">
                <div class="weekly-header">
                    <h3>📊 周总结</h3>
                    <span class="weekly-range">${weekStart} ~ ${weekEnd}</span>
                    <button onclick="weekly.close()" class="modal-close">&times;</button>
                </div>
                <div class="weekly-body">
                    <div class="weekly-section">
                        <h4>✅ 本周完成</h4>
                        <div class="weekly-auto">${summary.completed || '暂无记录'}</div>
                    </div>
                    <div class="weekly-section">
                        <h4>📝 手动补充</h4>
                        <textarea id="weekly-manual" placeholder="补充本周的收获、问题、下周计划...">${summary.manual || ''}</textarea>
                    </div>
                </div>
                <div class="weekly-footer">
                    <button onclick="weekly.save('${weekKey}')" class="btn-save">保存</button>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', html);
    }

    async generateSummary(weekStart, weekEnd) {
        let completed = [];

        // 从TodoList获取完成的任务
        const todoData = await DataStore.get('todo-list');
        const todos = todoData.todos || [];
        todos.filter(t => t.done && t.updated && t.updated.split('T')[0] >= weekStart && t.updated.split('T')[0] <= weekEnd)
            .forEach(t => completed.push(`- ${t.text}`));

        // 从每日打卡获取
        const dailyData = await DataStore.get('daily-check');
        const coreNames = { 'core-lc': 'LeetCode', 'core-ml': 'ML复习', 'core-sqlcpp': 'SQL/C++' };
        Object.entries(dailyData).forEach(([date, tasks]) => {
            if (date >= weekStart && date <= weekEnd) {
                Object.entries(tasks).forEach(([id, data]) => {
                    if (data && data.done && coreNames[id]) {
                        completed.push(`- ${date} ${coreNames[id]}`);
                    }
                });
            }
        });

        return {
            week: weekStart,
            completed: completed.length > 0 ? completed.join('\n') : '暂无记录',
            manual: '',
            generated: new Date().toISOString()
        };
    }

    async save(weekKey) {
        const manual = document.getElementById('weekly-manual').value;
        const data = await DataStore.get(this.dataKey);
        const summaries = data.summaries || [];

        const idx = summaries.findIndex(s => s.week === weekKey);
        if (idx !== -1) {
            summaries[idx].manual = manual;
            summaries[idx].updated = new Date().toISOString();
        } else {
            summaries.push({
                week: weekKey,
                manual: manual,
                created: new Date().toISOString()
            });
        }

        data.summaries = summaries;
        await DataStore.set(this.dataKey, data);
        alert('已保存');
    }

    getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        d.setDate(d.getDate() - day);
        return d.toISOString().split('T')[0];
    }

    getWeekEnd(date) {
        const d = new Date(date);
        const day = d.getDay();
        d.setDate(d.getDate() + (6 - day));
        return d.toISOString().split('T')[0];
    }

    close() {
        const modal = document.getElementById('weekly-modal');
        if (modal) modal.remove();
    }
}

// ==================== 样式注入 ====================
const widgetStyles = `
<style>
/* 日历样式 */
.cal-header { display:flex; align-items:center; gap:8px; margin-bottom:12px; }
.cal-nav { background:none; border:none; color:#38bdf8; font-size:1.1em; cursor:pointer; padding:4px 8px; border-radius:4px; }
.cal-nav:hover { background:#334155; }
.cal-title { flex:1; text-align:center; font-weight:600; color:#fff; }
.cal-today-btn { background:#38bdf8; border:none; border-radius:4px; padding:4px 10px; color:#000; font-size:0.8em; cursor:pointer; }
.cal-weekdays { display:grid; grid-template-columns:repeat(7,1fr); text-align:center; font-size:0.75em; color:#94a3b8; margin-bottom:4px; }
.cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; }
.cal-cell { min-height:80px; background:#0f172a; border-radius:4px; padding:4px; cursor:pointer; transition:background 0.2s; }
.cal-cell:hover { background:#1a2332; }
.cal-cell.drag-over { outline:2px dashed #38bdf8; outline-offset:-2px; background:#1a2a3a; }
.cal-cell.empty { background:transparent; cursor:default; }
.cal-cell.today { outline:2px solid #38bdf8; outline-offset:-2px; }
.cal-day-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; }
.cal-day-num { font-size:0.8em; color:#94a3b8; }
.cal-cell.today .cal-day-num { color:#38bdf8; font-weight:700; }
.cal-status-dot { width:6px; height:6px; border-radius:50%; flex-shrink:0; }
.cal-status-dot.all-done { background:#4ade80; }
.cal-status-dot.partial { background:#fbbf24; }
.cal-tasks { display:flex; flex-direction:column; gap:2px; }
.cal-task-item { font-size:0.65em; padding:2px 4px; border-radius:2px; color:#fff; cursor:grab; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.cal-task-item:active { cursor:grabbing; }
.cal-more { font-size:0.65em; color:#94a3b8; text-align:center; padding:2px; }
.cal-tooltip { position:absolute; background:#1e293b; border:1px solid #334155; border-radius:8px; padding:10px; max-width:200px; z-index:1000; box-shadow:0 4px 12px rgba(0,0,0,0.3); }
.tooltip-title { font-weight:600; color:#fff; margin-bottom:4px; font-size:0.85em; }
.tooltip-meta { font-size:0.75em; color:#94a3b8; margin-bottom:6px; }
.tooltip-subtasks { border-top:1px solid #334155; padding-top:6px; }
.tooltip-subtask { font-size:0.75em; color:#e2e8f0; padding:2px 0; }

/* 本月规划 */
.cal-month-plan { margin-top:12px; padding-top:12px; border-top:1px solid #334155; }
.cal-month-plan-title { font-size:0.85em; color:#38bdf8; font-weight:600; margin-bottom:8px; }
.cal-plan-date { display:flex; gap:8px; padding:4px 0; font-size:0.8em; }
.cal-plan-date.past { opacity:0.5; }
.cal-plan-date-label { color:#94a3b8; min-width:40px; }
.cal-plan-tasks { flex:1; }
.cal-plan-task { color:#e2e8f0; padding:2px 0; }
.cal-plan-task.done { text-decoration:line-through; color:#64748b; }
.cal-plan-check { margin-right:4px; }

/* 月打卡进度条 */
.cal-month-progress { margin-top:12px; padding-top:12px; border-top:1px solid #334155; }
.cal-month-progress-label { font-size:0.8em; color:#94a3b8; margin-bottom:6px; }
.cal-month-progress-bar { height:6px; background:#334155; border-radius:3px; overflow:hidden; }
.cal-month-progress-fill { height:100%; background:linear-gradient(90deg,#38bdf8,#4ade80); border-radius:3px; transition:width 0.3s; }

/* 日期详情弹窗 */
.day-detail-popup { background:#1e293b; border:1px solid #334155; border-radius:12px; padding:20px; min-width:300px; max-width:400px; }
.day-detail-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; font-weight:600; color:#fff; }
.day-detail-close { background:none; border:none; color:#94a3b8; font-size:1.3em; cursor:pointer; }
.day-detail-tasks { max-height:200px; overflow-y:auto; margin-bottom:12px; }
.day-detail-task { display:flex; align-items:center; gap:8px; padding:6px 0; }
.task-color { width:8px; height:8px; border-radius:2px; flex-shrink:0; }
.task-text { font-size:0.9em; color:#e2e8f0; }
.task-text.done { text-decoration:line-through; color:#64748b; }
.day-detail-actions { display:flex; gap:8px; }
.day-add-btn { flex:1; background:#334155; border:1px dashed #475569; border-radius:6px; padding:8px; color:#94a3b8; cursor:pointer; font-size:0.85em; }
.day-add-btn:hover { background:#38bdf8; color:#000; border-color:#38bdf8; }
.day-add-btn.event { border-color:#a78bfa; }

/* TodoList样式 */
.todo-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
.todo-views { display:flex; gap:4px; background:#0f172a; border-radius:6px; padding:2px; }
.todo-view-btn { background:none; border:none; padding:6px 12px; color:#94a3b8; font-size:0.8em; cursor:pointer; border-radius:4px; }
.todo-view-btn.active { background:#38bdf8; color:#000; }
.todo-add-btn { background:#38bdf8; border:none; border-radius:6px; padding:6px 14px; color:#000; font-size:0.85em; font-weight:600; cursor:pointer; }
.todo-search-row { margin-bottom:8px; }
.todo-search-input { width:100%; background:#0f172a; border:1px solid #334155; border-radius:6px; padding:6px 10px; color:#e2e8f0; font-size:0.85em; outline:none; }
.todo-search-input:focus { border-color:#38bdf8; }
.todo-list { max-height:400px; overflow-y:auto; }
.todo-empty { text-align:center; color:#64748b; padding:30px 0; font-size:0.9em; }
.todo-category-header { font-size:0.8em; color:#94a3b8; font-weight:600; padding:8px 0 4px; border-bottom:1px solid #334155; margin-bottom:4px; }
.todo-item { display:flex; align-items:flex-start; gap:8px; padding:10px 6px; border-bottom:1px solid rgba(51,65,85,0.3); transition:background 0.2s; }
.todo-item:hover { background:rgba(56,189,248,0.05); }
.todo-item.done { opacity:0.6; }
.todo-item.overdue { border-left:3px solid #f87171; }
.todo-item input[type="checkbox"] { width:16px; height:16px; accent-color:#38bdf8; cursor:pointer; margin-top:2px; }
.todo-content { flex:1; cursor:pointer; }
.todo-text { font-size:0.9em; color:#e2e8f0; }
.todo-item.done .todo-text { text-decoration:line-through; color:#64748b; }
.todo-meta { display:flex; gap:8px; margin-top:4px; font-size:0.75em; flex-wrap:wrap; }
.todo-deadline { color:#94a3b8; }
.todo-deadline.overdue { color:#f87171; }
.todo-priority { padding:1px 6px; border-radius:3px; }
.priority-urgent { background:#f87171; color:#fff; }
.priority-important { background:#fbbf24; color:#000; }
.priority-normal { background:#334155; color:#94a3b8; }
.todo-subtask-count { color:#94a3b8; }
.todo-remove-btn { background:none; border:none; color:#64748b; cursor:pointer; font-size:1.1em; padding:0 4px; opacity:0; transition:opacity 0.2s; }
.todo-item:hover .todo-remove-btn { opacity:1; }
.todo-remove-btn:hover { color:#f87171; }
.todo-subtasks { margin-left:28px; padding:4px 0; }
.todo-subtask { display:flex; align-items:center; gap:6px; padding:3px 0; }
.todo-subtask input[type="checkbox"] { width:14px; height:14px; accent-color:#38bdf8; }
.subtask-text { font-size:0.8em; color:#e2e8f0; }
.subtask-text.done { text-decoration:line-through; color:#64748b; }

/* 自定义日期选择器 */
.custom-date-picker { position:relative; }
.custom-date-picker input { cursor:pointer; }
.date-picker-dropdown { display:none; position:absolute; top:100%; left:0; z-index:100; background:#1e293b; border:1px solid #475569; border-radius:10px; padding:12px; box-shadow:0 8px 24px rgba(0,0,0,0.4); min-width:280px; }
.dp-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
.dp-nav { background:none; border:none; color:#38bdf8; font-size:1em; cursor:pointer; padding:4px 8px; border-radius:4px; }
.dp-nav:hover { background:#334155; }
.dp-title { color:#fff; font-weight:600; font-size:0.9em; }
.dp-weekdays { display:grid; grid-template-columns:repeat(7,1fr); text-align:center; font-size:0.7em; color:#94a3b8; margin-bottom:4px; }
.dp-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; }
.dp-cell { text-align:center; padding:6px 2px; border-radius:4px; cursor:pointer; font-size:0.8em; color:#e2e8f0; }
.dp-cell:hover { background:#334155; }
.dp-cell.empty { cursor:default; }
.dp-cell.today { color:#38bdf8; font-weight:700; }
.dp-cell.selected { background:#38bdf8; color:#000; font-weight:700; }
.dp-actions { display:flex; justify-content:space-between; margin-top:8px; padding-top:8px; border-top:1px solid #334155; }
.dp-clear, .dp-today { background:none; border:none; color:#94a3b8; font-size:0.8em; cursor:pointer; padding:4px 8px; border-radius:4px; }
.dp-clear:hover, .dp-today:hover { background:#334155; color:#38bdf8; }

/* Todo弹窗 */
.todo-modal-overlay { position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:1000; display:flex; align-items:center; justify-content:center; }
.todo-modal { background:#1e293b; border-radius:12px; width:90%; max-width:500px; max-height:80vh; overflow-y:auto; }
.todo-modal-header { display:flex; justify-content:space-between; align-items:center; padding:16px 20px; border-bottom:1px solid #334155; }
.todo-modal-header h3 { color:#fff; font-size:1.1em; }
.modal-close { background:none; border:none; color:#94a3b8; font-size:1.3em; cursor:pointer; }
.todo-modal-body { padding:20px; }
.form-group { margin-bottom:14px; }
.form-group label { display:block; font-size:0.85em; color:#94a3b8; margin-bottom:6px; }
.form-group input, .form-group select, .form-group textarea { width:100%; background:#0f172a; border:1px solid #334155; border-radius:6px; padding:8px 12px; color:#e2e8f0; font-size:0.9em; }
.form-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.subtask-input-row { display:flex; gap:6px; margin-bottom:6px; }
.subtask-input { flex:1; }
.subtask-remove { background:none; border:none; color:#64748b; cursor:pointer; font-size:1.1em; }
.subtask-remove:hover { color:#f87171; }
.add-subtask-btn { background:none; border:1px dashed #475569; border-radius:4px; padding:6px 12px; color:#94a3b8; cursor:pointer; font-size:0.8em; }
.add-subtask-btn:hover { border-color:#38bdf8; color:#38bdf8; }
.todo-modal-footer { display:flex; justify-content:flex-end; gap:10px; padding:16px 20px; border-top:1px solid #334155; }
.btn-cancel { background:#334155; border:none; border-radius:6px; padding:8px 20px; color:#94a3b8; cursor:pointer; }
.btn-save { background:#38bdf8; border:none; border-radius:6px; padding:8px 20px; color:#000; font-weight:600; cursor:pointer; }

/* 记事本样式 */
.journal-btn, .tracker-btn, .weekly-btn { background:#334155; border:none; border-radius:8px; width:40px; height:40px; font-size:1.2em; cursor:pointer; transition:background 0.2s; }
.journal-btn:hover, .tracker-btn:hover, .weekly-btn:hover { background:#475569; }
.journal-overlay, .tracker-overlay, .weekly-overlay { position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:1000; display:flex; align-items:center; justify-content:center; }
.journal-modal { background:#1e293b; border-radius:12px; width:90%; max-width:800px; max-height:85vh; overflow-y:auto; }
.tracker-modal, .weekly-modal { background:#1e293b; border-radius:12px; width:90%; max-width:600px; max-height:80vh; overflow-y:auto; }
.journal-header, .tracker-header, .weekly-header { display:flex; justify-content:space-between; align-items:center; padding:16px 20px; border-bottom:1px solid #334155; }
.journal-header h3, .tracker-header h3, .weekly-header h3 { color:#fff; font-size:1.1em; }
.journal-body, .tracker-body, .weekly-body { padding:20px; }
.journal-date-nav { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
.journal-date-nav button { background:#334155; border:none; color:#38bdf8; padding:4px 8px; border-radius:4px; cursor:pointer; }
.journal-date-nav span { color:#fff; font-weight:600; }
.journal-content { width:100%; min-height:400px; background:#0f172a; border:1px solid #334155; border-radius:8px; padding:12px; color:#e2e8f0; font-size:0.9em; resize:vertical; }
#weekly-manual { width:100%; min-height:200px; background:#0f172a; border:1px solid #334155; border-radius:8px; padding:12px; color:#e2e8f0; font-size:0.9em; resize:vertical; }
.journal-footer, .weekly-footer { display:flex; justify-content:flex-end; padding:16px 20px; border-top:1px solid #334155; }

/* 投递追踪样式 */
.tracker-stats { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-bottom:16px; }
.tracker-stat { background:#0f172a; border-radius:8px; padding:12px; text-align:center; }
.tracker-stat .stat-num { font-size:1.5em; font-weight:700; color:#38bdf8; display:block; }
.tracker-stat .stat-label { font-size:0.75em; color:#94a3b8; }
.tracker-add-btn { width:100%; background:#334155; border:1px dashed #475569; border-radius:6px; padding:8px; color:#94a3b8; cursor:pointer; margin-bottom:12px; }
.tracker-add-btn:hover { border-color:#38bdf8; color:#38bdf8; }
.tracker-list { max-height:400px; overflow-y:auto; }
.tracker-empty { text-align:center; color:#64748b; padding:30px 0; }
.tracker-item { background:#0f172a; border-radius:8px; padding:12px; margin-bottom:8px; }
.tracker-item-main { display:flex; align-items:center; gap:8px; margin-bottom:6px; }
.tracker-company { font-weight:600; color:#fff; }
.tracker-position { color:#94a3b8; font-size:0.85em; }
.tracker-stage { font-size:0.75em; padding:2px 8px; border-radius:10px; color:#fff; }
.tracker-item-meta { font-size:0.8em; color:#64748b; margin-bottom:8px; display:flex; gap:12px; }
.tracker-item-actions { display:flex; gap:8px; align-items:center; }
.tracker-item-actions select { background:#1e293b; border:1px solid #334155; border-radius:4px; padding:4px 8px; color:#e2e8f0; font-size:0.8em; }
.tracker-note-btn, .tracker-remove-btn { background:none; border:none; cursor:pointer; font-size:1em; padding:2px 6px; }
.tracker-note-btn { color:#94a3b8; }
.tracker-remove-btn { color:#64748b; }
.tracker-remove-btn:hover { color:#f87171; }

/* 周总结样式 */
.weekly-range { font-size:0.85em; color:#94a3b8; }
.weekly-section { margin-bottom:16px; }
.weekly-section h4 { font-size:0.9em; color:#38bdf8; margin-bottom:8px; }
.weekly-auto { background:#0f172a; border-radius:6px; padding:12px; font-size:0.85em; color:#e2e8f0; white-space:pre-wrap; }
.weekly-manual { width:100%; min-height:100px; }

/* 工具栏 */
.widget-toolbar { display:flex; gap:8px; align-items:center; }

/* 响应式 */
@media (max-width:600px) {
    .cal-cell { min-height:60px; }
    .cal-task-item { font-size:0.6em; }
    .form-row { grid-template-columns:1fr; }
    .tracker-stats { grid-template-columns:1fr; }
}
</style>`;

document.head.insertAdjacentHTML('beforeend', widgetStyles);
