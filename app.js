// ============================================
// STATE MANAGEMENT - إدارة التطبيق
// ============================================

const AppState = {
    tasks: [],
    habits: [],
    resources: [],
    favorites: [],
    theme: 'light',
    currentFilter: 'all',
    currentSort: 'dueDate',
    editingTaskId: null,
    showFavoritesOnly: false
};

// ============================================
// LOCAL STORAGE MANAGER - إدارة التخزين المحلي
// ============================================

const Storage = {
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('خطأ في حفظ البيانات:', e);
            return false;
        }
    },

    load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('خطأ في تحميل البيانات:', e);
            return null;
        }
    },

    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('خطأ في حذف البيانات:', e);
            return false;
        }
    },

    clear() {
        try {
            const theme = AppState.theme;
            localStorage.clear();
            Storage.save('theme', theme);
            return true;
        } catch (e) {
            console.error('خطأ في مسح البيانات:', e);
            return false;
        }
    }
};

// ============================================
// INITIALIZATION - تهيئة التطبيق
// ============================================

function init() {
    console.log('🚀 بدء تحميل التطبيق...');
    
    loadDataFromStorage();
    setupNavigation();
    setupEventListeners();
    applyTheme();
    setMinDate();
    updateDashboard();
    renderTasks();
    renderHabits();
    loadResources();
    
    console.log('✅ تم تحميل التطبيق بنجاح');
}

function loadDataFromStorage() {
    AppState.tasks = Storage.load('tasks') || [];
    AppState.habits = Storage.load('habits') || [];
    AppState.favorites = Storage.load('favorites') || [];
    AppState.theme = Storage.load('theme') || 'light';
    
    console.log(`📊 تم تحميل ${AppState.tasks.length} مهمة و ${AppState.habits.length} عادة`);
}

function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('taskDueDate').min = today;
    document.getElementById('quickDate').min = today;
}

// ============================================
// NAVIGATION - نظام التنقل SPA
// ============================================

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const menuToggle = document.getElementById('menuToggle');
    const nav = document.getElementById('mainNav');

    // Navigation click handlers
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            navigateToSection(targetId);
            nav.classList.remove('active');
        });
    });

    // Mobile menu toggle
    menuToggle.addEventListener('click', () => {
        nav.classList.toggle('active');
    });

    // Hash change handler
    window.addEventListener('hashchange', handleHashChange);

    // Initial navigation
    const initialHash = window.location.hash.substring(1) || 'dashboard';
    navigateToSection(initialHash);
}

function handleHashChange() {
    const hash = window.location.hash.substring(1) || 'dashboard';
    navigateToSection(hash);
}

function navigateToSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Show target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
        }
    });

    // Update hash without reload
    if (window.location.hash !== `#${sectionId}`) {
        window.location.hash = sectionId;
    }

    // Update dashboard when navigating to it
    if (sectionId === 'dashboard') {
        updateDashboard();
    }
}

// ============================================
//             EVENT LISTENERS  
// ============================================

function setupEventListeners() {
    // Quick add form
    document.getElementById('quickAddForm').addEventListener('submit', handleQuickAdd);

    // Task form
    document.getElementById('taskForm').addEventListener('submit', handleTaskSubmit);
    document.getElementById('taskCancelBtn').addEventListener('click', cancelTaskEdit);

    // Task filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', handleFilterClick);
    });

    // Task sort
    document.getElementById('taskSort').addEventListener('change', handleSortChange);

    // Tasks list - Event Delegation
    document.getElementById('tasksList').addEventListener('click', handleTaskAction);

    // Habit form
    document.getElementById('habitForm').addEventListener('submit', handleHabitSubmit);

    // Habits list - Event Delegation
    document.getElementById('habitsList').addEventListener('click', handleHabitAction);

    // Resources
    document.getElementById('resourceSearch').addEventListener('input', debounce(filterResources, 300));
    document.getElementById('resourceCategoryFilter').addEventListener('change', filterResources);
    document.getElementById('showFavoritesBtn').addEventListener('click', toggleFavoritesFilter);
    document.getElementById('retryLoadResources').addEventListener('click', loadResources);

    // Settings
    document.getElementById('themeToggle').addEventListener('change', toggleTheme);
    document.getElementById('resetDataBtn').addEventListener('click', resetData);
}

// Debounce utility for search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ============================================
//   DASHBOARD   
// ============================================

function updateDashboard() {
    updateSummaryCards();
    updateProgressBar();
    renderTodayTasks();
}

function updateSummaryCards() {
    const now = new Date();
    const twoDaysLater = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    // Count tasks due soon (within 2 days)
    const dueSoon = AppState.tasks.filter(task => {
        if (task.completed) return false;
        const dueDate = new Date(task.dueDate);
        return dueDate >= now && dueDate <= twoDaysLater;
    }).length;

    // Count completed tasks
    const completed = AppState.tasks.filter(task => task.completed).length;

    // Calculate habit achievements
    const achievedHabits = AppState.habits.filter(habit => {
        const checkedDays = habit.progress.filter(p => p).length;
        return checkedDays >= habit.goal;
    }).length;

    // Update DOM
    document.getElementById('dueSoonCount').textContent = dueSoon;
    document.getElementById('completedCount').textContent = completed;
    document.getElementById('habitStreak').textContent = `${achievedHabits}/${AppState.habits.length}`;
}

function updateProgressBar() {
    const totalTasks = AppState.tasks.length;
    const completedTasks = AppState.tasks.filter(t => t.completed).length;
    const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    const progressFill = document.getElementById('progressFill');
    const progressLabel = document.getElementById('progressLabel');
    const progressText = document.getElementById('progressText');
    
    progressFill.style.width = `${percentage}%`;
    progressLabel.textContent = `${percentage}%`;
    
    if (totalTasks === 0) {
        progressText.textContent = 'لم تضف أي مهمة بعد';
    } else if (percentage === 100) {
        progressText.textContent = '🎉 ممتاز! أكملت جميع المهام!';
    } else if (percentage >= 75) {
        progressText.textContent = `رائع! أكملت ${completedTasks} من ${totalTasks} مهمة`;
    } else if (percentage >= 50) {
        progressText.textContent = `جيد! أكملت ${completedTasks} من ${totalTasks} مهمة`;
    } else {
        progressText.textContent = `أكملت ${completedTasks} من ${totalTasks} مهمة`;
    }
}

function renderTodayTasks() {
    const container = document.getElementById('todayTasks');
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const twoDaysLater = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    const todayTasks = AppState.tasks.filter(task => {
        if (task.completed) return false;
        const dueDate = new Date(task.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        return dueDate >= now && dueDate <= twoDaysLater;
    }).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    if (todayTasks.length === 0) {
        container.innerHTML = '<p class="empty-state">🎉 لا توجد مهام قريبة! وقت للراحة</p>';
        return;
    }

    container.innerHTML = todayTasks.map(task => `
        <div class="task-item priority-${task.priority}" style="margin-bottom: 1rem;">
            <div class="task-header">
                <h4 class="task-title">${escapeHtml(task.title)}</h4>
            </div>
            <div class="task-meta">
                <span>📅 ${formatDate(task.dueDate)}</span>
                <span>⚡ ${getPriorityText(task.priority)}</span>
                ${task.category ? `<span>🏷️ ${escapeHtml(task.category)}</span>` : ''}
            </div>
        </div>
    `).join('');
}

// ============================================
//   TASKS    
// ============================================

function handleQuickAdd(e) {
    e.preventDefault();
    
    const title = document.getElementById('quickTitle').value.trim();
    const dueDate = document.getElementById('quickDate').value;

    if (!title || !dueDate) {
        alert('الرجاء ملء جميع الحقول المطلوبة');
        return;
    }

    const task = {
        id: Date.now(),
        title,
        description: '',
        dueDate,
        priority: 'medium',
        category: '',
        completed: false
    };

    AppState.tasks.push(task);
    Storage.save('tasks', AppState.tasks);
    
    e.target.reset();
    updateDashboard();
    renderTasks();
    
    showNotification('✅ تمت إضافة المهمة بنجاح');
}

function handleTaskSubmit(e) {
    e.preventDefault();

    // Clear previous errors
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');

    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const dueDate = document.getElementById('taskDueDate').value;
    const priority = document.getElementById('taskPriority').value;
    const category = document.getElementById('taskCategory').value.trim();

    // Validation
    let hasError = false;

    if (!title) {
        document.getElementById('titleError').textContent = 'العنوان مطلوب';
        hasError = true;
    }

    if (!dueDate) {
        document.getElementById('dateError').textContent = 'تاريخ الاستحقاق مطلوب';
        hasError = true;
    }

    if (hasError) return;

    if (AppState.editingTaskId) {
        // Update existing task
        const taskIndex = AppState.tasks.findIndex(t => t.id === AppState.editingTaskId);
        if (taskIndex !== -1) {
            AppState.tasks[taskIndex] = {
                ...AppState.tasks[taskIndex],
                title,
                description,
                dueDate,
                priority,
                category
            };
        }
        AppState.editingTaskId = null;
        document.getElementById('formTitle').textContent = '➕ إضافة مهمة جديدة';
        document.getElementById('taskSubmitBtn').textContent = '💾 إضافة مهمة';
        document.getElementById('taskCancelBtn').style.display = 'none';
        
        showNotification('✅ تم تحديث المهمة بنجاح');
    } else {
        // Create new task
        const task = {
            id: Date.now(),
            title,
            description,
            dueDate,
            priority,
            category,
            completed: false
        };
        AppState.tasks.push(task);
        
        showNotification('✅ تمت إضافة المهمة بنجاح');
    }

    Storage.save('tasks', AppState.tasks);
    e.target.reset();
    renderTasks();
    updateDashboard();
}

function handleFilterClick(e) {
    const btn = e.target;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    AppState.currentFilter = btn.dataset.filter;
    renderTasks();
}

function handleSortChange(e) {
    AppState.currentSort = e.target.value;
    renderTasks();
}

function handleTaskAction(e) {
    const btn = e.target.closest('button');
    if (!btn) return;

    const taskItem = btn.closest('.task-item');
    if (!taskItem) return;
    
    const taskId = parseInt(taskItem.dataset.id);

    if (btn.classList.contains('complete-btn')) {
        toggleTaskComplete(taskId);
    } else if (btn.classList.contains('edit-btn')) {
        editTask(taskId);
    } else if (btn.classList.contains('delete-btn')) {
        deleteTask(taskId);
    }
}

function toggleTaskComplete(taskId) {
    const task = AppState.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        Storage.save('tasks', AppState.tasks);
        renderTasks();
        updateDashboard();
        
        if (task.completed) {
            showNotification('✅ تم إكمال المهمة!');
        }
    }
}

function editTask(taskId) {
    const task = AppState.tasks.find(t => t.id === taskId);
    if (!task) return;

    AppState.editingTaskId = taskId;

    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description;
    document.getElementById('taskDueDate').value = task.dueDate;
    document.getElementById('taskPriority').value = task.priority;
    document.getElementById('taskCategory').value = task.category;

    document.getElementById('formTitle').textContent = '✏️ تعديل المهمة';
    document.getElementById('taskSubmitBtn').textContent = '💾 حفظ التعديلات';
    document.getElementById('taskCancelBtn').style.display = 'inline-block';

    // Scroll to form
    document.querySelector('.task-form-card').scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
    });
}

function cancelTaskEdit() {
    AppState.editingTaskId = null;
    document.getElementById('taskForm').reset();
    document.getElementById('formTitle').textContent = '➕ إضافة مهمة جديدة';
    document.getElementById('taskSubmitBtn').textContent = '💾 إضافة مهمة';
    document.getElementById('taskCancelBtn').style.display = 'none';
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
}

function deleteTask(taskId) {
    if (confirm('هل أنت متأكد من حذف هذه المهمة؟ لا يمكن التراجع عن هذا الإجراء.')) {
        AppState.tasks = AppState.tasks.filter(t => t.id !== taskId);
        Storage.save('tasks', AppState.tasks);
        renderTasks();
        updateDashboard();
        
        showNotification('🗑️ تم حذف المهمة');
    }
}

function renderTasks() {
    const container = document.getElementById('tasksList');
    let filteredTasks = [...AppState.tasks];

    // Apply filter
    if (AppState.currentFilter === 'active') {
        filteredTasks = filteredTasks.filter(t => !t.completed);
    } else if (AppState.currentFilter === 'completed') {
        filteredTasks = filteredTasks.filter(t => t.completed);
    }

    // Apply sort
    filteredTasks.sort((a, b) => {
        if (AppState.currentSort === 'dueDate') {
            return new Date(a.dueDate) - new Date(b.dueDate);
        } else if (AppState.currentSort === 'priority') {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        } else if (AppState.currentSort === 'category') {
            return (a.category || '').localeCompare(b.category || '');
        }
        return 0;
    });

    if (filteredTasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state-large">
                <div class="empty-icon">📋</div>
                <h3>لا توجد مهام ${getFilterText()}</h3>
                <p>ابدأ بإضافة مهمتك الأولى من النموذج أعلاه!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredTasks.map(task => `
        <div class="task-item priority-${task.priority} ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-header">
                <h4 class="task-title">${escapeHtml(task.title)}</h4>
            </div>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span>📅 ${formatDate(task.dueDate)}</span>
                <span>${getPriorityIcon(task.priority)} ${getPriorityText(task.priority)}</span>
                ${task.category ? `<span>🏷️ ${escapeHtml(task.category)}</span>` : ''}
            </div>
            <div class="task-actions">
                <button class="complete-btn">${task.completed ? '↩️ إلغاء الإكمال' : '✓ إكمال'}</button>
                <button class="edit-btn">✏️ تعديل</button>
                <button class="delete-btn btn-danger">🗑️ حذف</button>
            </div>
        </div>
    `).join('');
}

function getFilterText() {
    if (AppState.currentFilter === 'active') return 'نشطة';
    if (AppState.currentFilter === 'completed') return 'مكتملة';
    return '';
}

// ============================================
//   HABITS    
// ============================================

function handleHabitSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('habitName').value.trim();
    const goal = parseInt(document.getElementById('habitGoal').value);

    if (!name) {
        alert('الرجاء إدخال اسم العادة');
        return;
    }

    if (goal < 1 || goal > 7) {
        alert('الهدف يجب أن يكون بين 1 و 7 أيام');
        return;
    }

    const habit = {
        id: Date.now(),
        name,
        goal,
        progress: [false, false, false, false, false, false, false]
    };

    AppState.habits.push(habit);
    Storage.save('habits', AppState.habits);
    
    e.target.reset();
    renderHabits();
    updateDashboard();
    
    showNotification('✅ تمت إضافة العادة بنجاح');
}

function handleHabitAction(e) {
    const dayBtn = e.target.closest('.day-btn');
    const deleteBtn = e.target.closest('.delete-habit-btn');

    if (dayBtn) {
        const habitItem = dayBtn.closest('.habit-item');
        const habitId = parseInt(habitItem.dataset.id);
        const dayIndex = parseInt(dayBtn.dataset.day);
        toggleHabitDay(habitId, dayIndex);
    } else if (deleteBtn) {
        const habitItem = deleteBtn.closest('.habit-item');
        const habitId = parseInt(habitItem.dataset.id);
        deleteHabit(habitId);
    }
}

function toggleHabitDay(habitId, dayIndex) {
    const habit = AppState.habits.find(h => h.id === habitId);
    if (habit) {
        habit.progress[dayIndex] = !habit.progress[dayIndex];
        Storage.save('habits', AppState.habits);
        renderHabits();
        updateDashboard();
    }
}

function deleteHabit(habitId) {
    if (confirm('هل أنت متأكد من حذف هذه العادة؟')) {
        AppState.habits = AppState.habits.filter(h => h.id !== habitId);
        Storage.save('habits', AppState.habits);
        renderHabits();
        updateDashboard();
        
        showNotification('🗑️ تم حذف العادة');
    }
}

function renderHabits() {
    const container = document.getElementById('habitsList');
    const days = ['الجمعة', 'السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

    if (AppState.habits.length === 0) {
        container.innerHTML = `
            <div class="empty-state-large">
                <div class="empty-icon">🎯</div>
                <h3>لا توجد عادات بعد</h3>
                <p>ابدأ ببناء عاداتك الإيجابية الآن!</p>
            </div>
        `;
        updateWeeklySummary();
        return;
    }

    container.innerHTML = AppState.habits.map(habit => {
        const checkedCount = habit.progress.filter(p => p).length;
        const isAchieved = checkedCount >= habit.goal;
        
        return `
            <div class="habit-item" data-id="${habit.id}">
                <div class="habit-header">
                    <h4 class="habit-name">${escapeHtml(habit.name)}</h4>
                    <span class="habit-goal">${isAchieved ? '🎯' : '⏳'} الهدف: ${habit.goal} أيام</span>
                </div>
                <div class="habit-days">
                    ${habit.progress.map((checked, index) => `
                        <button class="day-btn ${checked ? 'checked' : ''}" data-day="${index}">
                            ${days[index]}
                        </button>
                    `).join('')}
                </div>
                <div class="habit-footer">
                    <span class="habit-progress">${checkedCount} / ${habit.goal} ${isAchieved ? '✓' : ''}</span>
                    <button class="delete-habit-btn btn-danger">🗑️ حذف</button>
                </div>
            </div>
        `;
    }).join('');

    updateWeeklySummary();
}

function updateWeeklySummary() {
    const achieved = AppState.habits.filter(habit => {
        const checkedCount = habit.progress.filter(p => p).length;
        return checkedCount >= habit.goal;
    }).length;

    const total = AppState.habits.length;
    const percentage = total > 0 ? Math.round((achieved / total) * 100) : 0;

    document.getElementById('weeklySummary').textContent = 
        total === 0 ? 'لم تضف أي عادة بعد' : `${achieved} من ${total} أهداف محققة (${percentage}%)`;
}

// ============================================
//   RESOURCES    
// ============================================

let allResources = [];

async function loadResources() {
    const loadingEl = document.getElementById('resourcesLoading');
    const errorEl = document.getElementById('resourcesError');
    const listEl = document.getElementById('resourcesList');

    loadingEl.style.display = 'block';
    errorEl.style.display = 'none';
    listEl.style.display = 'none';

    try {
        const response = await fetch('./resources.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        allResources = await response.json();
        AppState.resources = allResources;

        // Populate category filter
        const categories = [...new Set(allResources.map(r => r.category))].sort();
        const categoryFilter = document.getElementById('resourceCategoryFilter');
        categoryFilter.innerHTML = '<option value="all">جميع الفئات</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

        loadingEl.style.display = 'none';
        listEl.style.display = 'block';
        renderResources();
        
        console.log(`✅ تم تحميل ${allResources.length} مورد تعليمي`);
    } catch (error) {
        console.error('❌ خطأ في تحميل الموارد:', error);
        loadingEl.style.display = 'none';
        errorEl.style.display = 'block';
    }
}

function filterResources() {
    renderResources();
}

function toggleFavoritesFilter() {
    AppState.showFavoritesOnly = !AppState.showFavoritesOnly;
    const btn = document.getElementById('showFavoritesBtn');
    btn.classList.toggle('active', AppState.showFavoritesOnly);
    renderResources();
}

function renderResources() {
    const container = document.getElementById('resourcesList');
    const searchTerm = document.getElementById('resourceSearch').value.toLowerCase().trim();
    const categoryFilter = document.getElementById('resourceCategoryFilter').value;

    let filtered = allResources.filter(resource => {
        const matchesSearch = !searchTerm || 
                            resource.title.toLowerCase().includes(searchTerm) ||
                            resource.description.toLowerCase().includes(searchTerm);
        const matchesCategory = categoryFilter === 'all' || resource.category === categoryFilter;
        const matchesFavorites = !AppState.showFavoritesOnly || AppState.favorites.includes(resource.id);
        
        return matchesSearch && matchesCategory && matchesFavorites;
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state-large">
                <div class="empty-icon">📚</div>
                <h3>لا توجد موارد</h3>
                <p>${AppState.showFavoritesOnly ? 'لم تضف أي موارد للمفضلة بعد' : 'جرب البحث بكلمات أخرى'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(resource => {
        const isFavorite = AppState.favorites.includes(resource.id);
        return `
            <div class="resource-item" data-id="${resource.id}">
                <div class="resource-content">
                    <span class="resource-category">${escapeHtml(resource.category)}</span>
                    <h4>${escapeHtml(resource.title)}</h4>
                    <p class="resource-description">${escapeHtml(resource.description)}</p>
                    <a href="${escapeHtml(resource.link)}" target="_blank" rel="noopener noreferrer" class="resource-link">
                        فتح المورد ↗
                    </a>
                </div>
                <button class="favorite-btn" onclick="toggleFavorite(${resource.id})" title="${isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}">
                    ${isFavorite ? '⭐' : '☆'}
                </button>
            </div>
        `;
    }).join('');
}

function toggleFavorite(resourceId) {
    const index = AppState.favorites.indexOf(resourceId);
    if (index > -1) {
        AppState.favorites.splice(index, 1);
        showNotification('تمت الإزالة من المفضلة');
    } else {
        AppState.favorites.push(resourceId);
        showNotification('⭐ تمت الإضافة للمفضلة');
    }
    Storage.save('favorites', AppState.favorites);
    renderResources();
}

// ============================================
//   SETTINGS  
// ============================================

function toggleTheme() {
    AppState.theme = AppState.theme === 'light' ? 'dark' : 'light';
    Storage.save('theme', AppState.theme);
    applyTheme();
    
    showNotification(`تم التبديل إلى الوضع ${AppState.theme === 'dark' ? 'الداكن 🌙' : 'الفاتح ☀️'}`);
}

function applyTheme() {
    document.body.classList.toggle('dark', AppState.theme === 'dark');
    document.getElementById('themeToggle').checked = AppState.theme === 'dark';
}

function resetData() {
    const confirmed = confirm(
        '⚠️ تحذير!\n\n' +
        'هل أنت متأكد من حذف جميع البيانات؟\n\n' +
        'سيتم حذف:\n' +
        `• ${AppState.tasks.length} مهمة\n` +
        `• ${AppState.habits.length} عادة\n` +
        `• ${AppState.favorites.length} مورد مفضل\n\n` +
        'لا يمكن التراجع عن هذا الإجراء!'
    );
    
    if (confirmed) {
        const doubleCheck = confirm('هل أنت متأكد تماماً؟ هذا آخر تحذير!');
        
        if (doubleCheck) {
            Storage.clear();
            AppState.tasks = [];
            AppState.habits = [];
            AppState.favorites = [];
            
            renderTasks();
            renderHabits();
            renderResources();
            updateDashboard();
            
            alert('✅ تم حذف جميع البيانات بنجاح');
            showNotification('🗑️ تم إعادة تعيين التطبيق');
        }
    }
}

// ============================================
//          UTILITY FUNCTIONS   
// ============================================

function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const taskDate = new Date(date);
    taskDate.setHours(0, 0, 0, 0);

    if (taskDate.getTime() === today.getTime()) {
        return 'اليوم';
    } else if (taskDate.getTime() === tomorrow.getTime()) {
        return 'غداً';
    } else if (taskDate.getTime() === yesterday.getTime()) {
        return 'أمس';
    }

    // Check if overdue
    if (taskDate < today) {
        const diffDays = Math.floor((today - taskDate) / (1000 * 60 * 60 * 24));
        return `متأخر ${diffDays} ${diffDays === 1 ? 'يوم' : 'أيام'}`;
    }

    return date.toLocaleDateString('ar-SA', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        weekday: 'short'
    });
}

function getPriorityText(priority) {
    const map = {
        high: 'عالية',
        medium: 'متوسطة',
        low: 'منخفضة'
    };
    return map[priority] || priority;
}

function getPriorityIcon(priority) {
    const map = {
        high: '🔴',
        medium: '🟡',
        low: '🟢'
    };
    return map[priority] || '⚪';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    // Simple notification system
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        bottom: 2rem;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #4a90e2, #6ba3e8);
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        z-index: 1000;
        font-weight: 600;
        animation: slideUp 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideDown 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2500);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideUp {
        from {
            transform: translateX(-50%) translateY(100px);
            opacity: 0;
        }
        to {
            transform: translateX(-50%) translateY(0);
            opacity: 1;
        }
    }
    @keyframes slideDown {
        from {
            transform: translateX(-50%) translateY(0);
            opacity: 1;
        }
        to {
            transform: translateX(-50%) translateY(100px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// ============================================
// START APPLICATION - بدء التطبيق
// ============================================

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Log app info
console.log('%c📚 منظم الطالب', 'font-size: 20px; font-weight: bold; color: #4a90e2;');
console.log('%cتطبيق SPA متكامل لإدارة المهام والعادات', 'font-size: 12px; color: #7f8c8d;');
console.log('%cتم التطوير باستخدام: HTML5, CSS3, Vanilla JavaScript', 'font-size: 10px; color: #95a5a6;');