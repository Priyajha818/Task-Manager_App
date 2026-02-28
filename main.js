/* --- State Management --- */
let tasks = JSON.parse(localStorage.getItem('nextask-tasks')) || [
    { id: 1, title: 'Design System Update', desc: 'Refine the glassmorphism components and color palette.', priority: 'high', category: 'design', status: 'doing', date: new Date().toISOString() },
    { id: 2, title: 'API Integration', desc: 'Connect the frontend to the task service.', priority: 'urgent', category: 'coding', status: 'todo', date: new Date().toISOString() },
    { id: 3, title: 'User Research', desc: 'Interview 5 stakeholders about the new workflow.', priority: 'medium', category: 'personal', status: 'done', date: new Date().toISOString() },
    { id: 4, title: 'Product Launch Prep', desc: 'Prepare all necessary assets for the launch.', priority: 'high', category: 'work', status: 'todo', date: new Date().toISOString() }
];

let currentView = 'dashboard';
let calendarDate = new Date();
let isDarkTheme = true;

/* --- DOM Elements --- */
const body = document.body;
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view-container');
const btnAddTask = document.getElementById('btn-add-task');
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const cancelTaskBtn = document.getElementById('cancel-task');
const taskItemsContainers = document.querySelectorAll('.task-items-container');
const themeToggle = document.querySelector('.theme-toggle');
const themeIcon = document.getElementById('theme-icon');

/* --- Initialization --- */
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    initCharts();
    renderTasks();
    setupEventListeners();
    renderCalendar();

    // Check saved theme
    const savedTheme = localStorage.getItem('nextask-theme');
    if (savedTheme === 'light') toggleTheme();
});

/* --- Event Listeners --- */
function setupEventListeners() {
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const viewId = item.getAttribute('data-view');
            if (!viewId) return;

            currentView = viewId;

            // Update UI
            navItems.forEach(ni => ni.classList.remove('active'));
            item.classList.add('active');

            views.forEach(v => {
                v.classList.remove('active');
                if (v.id === `${viewId}-view`) {
                    v.classList.add('active');
                }
            });

            if (viewId === 'calendar') renderCalendar();
            if (viewId === 'analytics') initAnalyticsCharts();
        });
    });

    // Theme Toggle
    themeToggle.addEventListener('click', toggleTheme);

    // Modal
    btnAddTask.addEventListener('click', () => taskModal.style.display = 'flex');
    cancelTaskBtn.addEventListener('click', () => taskModal.style.display = 'none');

    // Form Submit
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newTask = {
            id: Date.now(),
            title: document.getElementById('task-title').value,
            priority: document.getElementById('task-priority').value,
            category: document.getElementById('task-category').value,
            desc: document.getElementById('task-desc').value,
            status: 'todo',
            date: new Date().toISOString()
        };
        tasks.push(newTask);
        saveTasks();
        renderTasks();
        if (currentView === 'calendar') renderCalendar();
        updateInsights();
        taskModal.style.display = 'none';
        taskForm.reset();
    });

    // Calendar Nav
    document.getElementById('prevMonth')?.addEventListener('click', () => {
        calendarDate.setMonth(calendarDate.getMonth() - 1);
        renderCalendar();
    });

    document.getElementById('nextMonth')?.addEventListener('click', () => {
        calendarDate.setMonth(calendarDate.getMonth() + 1);
        renderCalendar();
    });

    document.getElementById('today-btn')?.addEventListener('click', () => {
        calendarDate = new Date();
        renderCalendar();
    });

    setupDragAndDrop();
}

/* --- Theme Logic --- */
function toggleTheme() {
    isDarkTheme = !isDarkTheme;
    if (isDarkTheme) {
        body.classList.remove('light-theme');
        body.classList.add('dark-theme');
        themeIcon.setAttribute('data-lucide', 'moon');
        localStorage.setItem('nextask-theme', 'dark');
    } else {
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
        themeIcon.setAttribute('data-lucide', 'sun');
        localStorage.setItem('nextask-theme', 'light');
    }
    lucide.createIcons();
    // Re-init charts to update colors if needed (optional)
    initCharts();
    if (currentView === 'analytics') initAnalyticsCharts();
}

/* --- Rendering --- */
function renderTasks() {
    taskItemsContainers.forEach(container => container.innerHTML = '');
    const dashboardTaskList = document.querySelector('.recent-tasks .task-list');
    if (dashboardTaskList) dashboardTaskList.innerHTML = '';

    tasks.forEach(task => {
        const taskEl = createTaskCard(task);

        const colId = `col-${task.status}`;
        const column = document.getElementById(colId);
        if (column) {
            column.querySelector('.task-items-container').appendChild(taskEl);
        }

        if (task.status !== 'done' && dashboardTaskList) {
            const row = document.createElement('div');
            row.className = 'task-row glass';
            row.innerHTML = `
                <div class="task-info">
                    <span class="tag tag-${task.category}">${task.category}</span>
                    <span class="title">${task.title}</span>
                </div>
                <div class="meta">
                    <span class="priority priority-${task.priority}">${task.priority}</span>
                    <span class="status-dot status-${task.status}"></span>
                </div>
            `;
            dashboardTaskList.appendChild(row);
        }
    });

    document.querySelectorAll('.kanban-column').forEach(col => {
        const count = col.querySelector('.task-items-container').children.length;
        col.querySelector('.count').textContent = count;
    });
}

function createTaskCard(task) {
    const div = document.createElement('div');
    div.className = 'task-item glass';
    div.draggable = true;
    div.dataset.id = task.id;

    div.innerHTML = `
        <span class="task-tag tag-${task.category}">${task.category}</span>
        <h4 class="task-title">${task.title}</h4>
        <p class="task-desc">${task.desc || 'No description provided.'}</p>
        <div class="task-footer">
            <span class="priority-label ${task.priority}">${task.priority}</span>
            <div class="task-actions">
                <button class="delete-task-btn" data-id="${task.id}"><i data-lucide="trash-2"></i></button>
            </div>
        </div>
    `;

    div.querySelector('.delete-task-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.id);
    });

    div.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', task.id);
        div.classList.add('dragging');
    });

    div.addEventListener('dragend', () => {
        div.classList.remove('dragging');
    });

    setTimeout(() => lucide.createIcons(), 0);
    return div;
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    if (currentView === 'calendar') renderCalendar();
    updateInsights();
}

function saveTasks() {
    localStorage.setItem('nextask-tasks', JSON.stringify(tasks));
}

/* --- Calendar Logic --- */
function renderCalendar() {
    const grid = document.getElementById('calendarGrid');
    const monthYear = document.getElementById('currentMonthYear');
    if (!grid) return;

    grid.innerHTML = '';

    const daysInMonth = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0).getDate();
    const firstDay = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1).getDay();

    monthYear.textContent = calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    // Header days
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => {
        const el = document.createElement('div');
        el.className = 'calendar-day-head';
        el.textContent = day;
        grid.appendChild(el);
    });

    // Empty cells for first week
    for (let i = 0; i < firstDay; i++) {
        const el = document.createElement('div');
        el.className = 'calendar-day other-month';
        grid.appendChild(el);
    }

    // Actual days
    const today = new Date();
    for (let d = 1; d <= daysInMonth; d++) {
        const el = document.createElement('div');
        const isToday = d === today.getDate() && calendarDate.getMonth() === today.getMonth() && calendarDate.getFullYear() === today.getFullYear();
        el.className = `calendar-day ${isToday ? 'today' : ''}`;

        el.innerHTML = `<span class="day-number">${d}</span><div class="day-tasks"></div>`;

        // Find tasks for this day
        const dayTasks = tasks.filter(t => {
            const tDate = new Date(t.date);
            return tDate.getDate() === d && tDate.getMonth() === calendarDate.getMonth() && tDate.getFullYear() === calendarDate.getFullYear();
        });

        const taskContainer = el.querySelector('.day-tasks');
        dayTasks.forEach(t => {
            const tag = document.createElement('span');
            tag.className = 'calendar-task-tag';
            tag.textContent = t.title;
            taskContainer.appendChild(tag);
        });

        grid.appendChild(el);
    }
}

/* --- Insights & Charts --- */
let activityChart, categoryChart, largeActivityChart, priorityChart, categoryBreakdownChart;

function initCharts() {
    const activityCtx = document.getElementById('activityChart')?.getContext('2d');
    const categoryCtx = document.getElementById('categoryChart')?.getContext('2d');

    if (activityCtx) {
        if (activityChart) activityChart.destroy();
        activityChart = new Chart(activityCtx, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Completed Tasks',
                    data: [3, 5, 2, 8, 4, 3, 6],
                    borderColor: '#00F5FF',
                    backgroundColor: 'rgba(0, 245, 255, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    y: { display: false },
                    x: { ticks: { color: isDarkTheme ? 'rgba(255,255,255,0.5)' : '#718096' } }
                }
            }
        });
    }

    if (categoryCtx) {
        if (categoryChart) categoryChart.destroy();
        categoryChart = new Chart(categoryCtx, {
            type: 'doughnut',
            data: {
                labels: ['Work', 'Personal', 'Design', 'Coding'],
                datasets: [{
                    data: [12, 19, 3, 5],
                    backgroundColor: ['#00F5FF', '#B666D2', '#00FF94', '#FF9B33'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                cutout: '70%',
                plugins: { legend: { display: false } }
            }
        });
    }
}

function initAnalyticsCharts() {
    const largeCtx = document.getElementById('largeActivityChart')?.getContext('2d');
    const priorityCtx = document.getElementById('priorityChart')?.getContext('2d');
    const catBreakdownCtx = document.getElementById('categoryBreakdownChart')?.getContext('2d');

    if (largeCtx) {
        if (largeActivityChart) largeActivityChart.destroy();
        largeActivityChart = new Chart(largeCtx, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Tasks Created',
                    data: [45, 52, 38, 65, 48, 70],
                    backgroundColor: '#00F5FF'
                }, {
                    label: 'Tasks Completed',
                    data: [30, 40, 25, 55, 35, 60],
                    backgroundColor: '#B666D2'
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    if (priorityCtx) {
        const pCounts = { urgent: 0, high: 0, medium: 0, low: 0 };
        tasks.forEach(t => pCounts[t.priority]++);

        if (priorityChart) priorityChart.destroy();
        priorityChart = new Chart(priorityCtx, {
            type: 'pie',
            data: {
                labels: ['Urgent', 'High', 'Medium', 'Low'],
                datasets: [{
                    data: Object.values(pCounts),
                    backgroundColor: ['#FF0000', '#FF4D4D', '#FF9B33', '#00FF94']
                }]
            }
        });
    }

    updateInsights();
}

function updateInsights() {
    const cats = { work: 0, personal: 0, design: 0, coding: 0 };
    tasks.forEach(t => cats[t.category]++);

    if (categoryChart) {
        categoryChart.data.datasets[0].data = Object.values(cats);
        categoryChart.update();
    }

    const completed = tasks.filter(t => t.status === 'done').length;
    const total = tasks.length || 1;
    const score = Math.round((completed / total) * 100);

    document.querySelectorAll('.highlight-card .value').forEach(el => {
        if (el.textContent.includes('%')) el.textContent = `${score}%`;
    });

    document.querySelectorAll('.highlight-card .progress-bar').forEach(pb => {
        pb.style.width = `${score}%`;
    });
}

/* --- Search Logic --- */
const searchInput = document.querySelector('.search-bar input');

searchInput?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();

    // Filter Kanban
    document.querySelectorAll('.task-item').forEach(el => {
        const title = el.querySelector('.task-title').textContent.toLowerCase();
        const desc = el.querySelector('.task-desc').textContent.toLowerCase();
        if (title.includes(query) || desc.includes(query)) {
            el.style.display = 'block';
        } else {
            el.style.display = 'none';
        }
    });

    // Filter Recent (Dashboard)
    document.querySelectorAll('.task-row').forEach(el => {
        const title = el.querySelector('.title').textContent.toLowerCase();
        if (title.includes(query)) {
            el.style.display = 'flex';
        } else {
            el.style.display = 'none';
        }
    });
});

function setupDragAndDrop() {
    taskItemsContainers.forEach(container => {
        container.addEventListener('dragover', (e) => {
            e.preventDefault();
            container.classList.add('drag-over');
        });

        container.addEventListener('dragleave', () => {
            container.classList.remove('drag-over');
        });

        container.addEventListener('drop', (e) => {
            e.preventDefault();
            container.classList.remove('drag-over');
            const taskId = parseInt(e.dataTransfer.getData('text/plain'));
            const newStatus = container.parentElement.id.replace('col-', '');

            const task = tasks.find(t => t.id === taskId);
            if (task) {
                task.status = newStatus;
                saveTasks();
                renderTasks();
                updateInsights();
            }
        });
    });
}
