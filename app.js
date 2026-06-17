// App State
let state = {
  tasks: [],
  filter: 'all', // 'all' | 'active' | 'completed'
  theme: 'default', // 'default' | 'aurora' | 'sunset' | 'cyberpunk' | 'alabaster'
  pomodoro: {
    taskId: null,
    subtaskId: null,
    duration: 20 * 60,
    timeLeft: 20 * 60,
    isRunning: false,
    lastUpdated: null
  }
};

const POMODORO_DEFAULT_DURATION = 20 * 60; // 20 minutes in seconds
let pomodoroInterval = null;
let pomodoroTickCount = 0; // Used to throttle localStorage writes to every 30 ticks


// SVG Progress Circle configuration
const CIRCLE_RADIUS = 50;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

// DOM Elements
const dateEl = document.getElementById('current-date');
const progressCircle = document.getElementById('progress-circle');
const progressPercent = document.getElementById('progress-percent');
const statTasksCount = document.getElementById('stat-tasks-count');
const statSubtasksCount = document.getElementById('stat-subtasks-count');
const statBar = document.getElementById('stat-bar');

const formNewTask = document.getElementById('form-new-task');
const inputTaskTitle = document.getElementById('task-title');
const textareaTaskDesc = document.getElementById('task-desc');
const formCollapsible = document.getElementById('form-collapsible');
const btnCancelTask = document.getElementById('btn-cancel-task');

const tasksListEl = document.getElementById('tasks-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const btnNewDay = document.getElementById('btn-new-day');
const btnThemeSelector = document.getElementById('btn-theme-selector');

// Modal Elements
const modalNewDay = document.getElementById('modal-new-day');
const btnCarryOver = document.getElementById('btn-carry-over');
const btnClearAll = document.getElementById('btn-clear-all');

const modalThemeSelector = document.getElementById('modal-theme-selector');
const themeOptionCards = document.querySelectorAll('.theme-option-card');

const modalEditTask = document.getElementById('modal-edit-task');
const formEditTask = document.getElementById('form-edit-task');
const editItemType = document.getElementById('edit-item-type');
const editTaskId = document.getElementById('edit-task-id');
const editSubtaskId = document.getElementById('edit-subtask-id');
const editTitleInput = document.getElementById('edit-title');
const editDescTextarea = document.getElementById('edit-desc');

const modalAddSubtask = document.getElementById('modal-add-subtask');
const formAddSubtask = document.getElementById('form-add-subtask');
const subtaskParentId = document.getElementById('subtask-parent-id');
const inputSubtaskTitle = document.getElementById('subtask-title');
const textareaSubtaskDesc = document.getElementById('subtask-desc');

// Pomodoro Elements
const pomodoroPanel = document.getElementById('pomodoro-panel');
const pomodoroTaskTitle = document.getElementById('pomodoro-task-title');
const pomodoroTimerDisplay = document.getElementById('pomodoro-timer-display');
const pomodoroProgressBar = document.getElementById('pomodoro-progress-bar');
const btnPomodoroPlayPause = document.getElementById('btn-pomodoro-play-pause');
const btnPomodoroStop = document.getElementById('btn-pomodoro-stop');
const btnClosePomodoro = document.getElementById('btn-close-pomodoro');

const modalPomodoroComplete = document.getElementById('modal-pomodoro-complete');
const pomodoroPromptTaskTitle = document.getElementById('pomodoro-prompt-task-title');
const btnPomodoroCompleteYes = document.getElementById('btn-pomodoro-complete-yes');
const btnPomodoroCompleteNo = document.getElementById('btn-pomodoro-complete-no');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupDate();
  setupProgressRing();
  loadState();
  registerEventListeners();
  render();
});

// Setup Date header
function setupDate() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const today = new Date();
  dateEl.textContent = today.toLocaleDateString('en-US', options);
}

// Setup SVG progress circle properties
function setupProgressRing() {
  progressCircle.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`;
  progressCircle.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;
}

// Load tasks from localStorage
function loadState() {
  const savedState = localStorage.getItem('daily_focus_state');
  if (savedState) {
    try {
      state = JSON.parse(savedState);
      // Ensure filter resets on load
      state.filter = 'all';

      // Ensure theme is set
      if (!state.theme) {
        state.theme = 'default';
      }

      // Ensure pomodoro state is initialized
      if (!state.pomodoro) {
        state.pomodoro = {
          taskId: null,
          subtaskId: null,
          duration: POMODORO_DEFAULT_DURATION,
          timeLeft: POMODORO_DEFAULT_DURATION,
          isRunning: false,
          lastUpdated: null
        };
      } else {
        // Recover active timer state
        if (state.pomodoro.isRunning && state.pomodoro.lastUpdated) {
          const elapsed = Math.floor((Date.now() - state.pomodoro.lastUpdated) / 1000);
          if (elapsed > 0) {
            state.pomodoro.timeLeft = Math.max(0, state.pomodoro.timeLeft - elapsed);
          }

          if (state.pomodoro.timeLeft <= 0) {
            state.pomodoro.isRunning = false;
            state.pomodoro.timeLeft = 0;
            setTimeout(() => {
              triggerPomodoroCompletion();
            }, 500);
          } else {
            startCountdownInterval();
          }
        }
      }
    } catch (e) {
      console.error('Error loading state from localStorage:', e);
      state = {
        tasks: [],
        filter: 'all',
        theme: 'default',
        pomodoro: {
          taskId: null,
          subtaskId: null,
          duration: POMODORO_DEFAULT_DURATION,
          timeLeft: POMODORO_DEFAULT_DURATION,
          isRunning: false,
          lastUpdated: null
        }
      };
    }
  } else {
    // Inject seed data if empty, for a beautiful first load experience
    state.tasks = [
      {
        id: 'seed-1',
        title: 'Review today\'s project requirements',
        description: 'Analyze specifications, clarify task checklists, and establish initial implementation scope.',
        completed: true,
        expanded: true,
        subtasks: [
          { id: 'seed-sub-1', title: 'Read the prompt details carefully', description: 'Ensure understanding of high-level vs subtask architecture.', completed: true },
          { id: 'seed-sub-2', title: 'Check local system Node/npm availability', description: 'Verified that powershell script execution or direct cmd commands work.', completed: true }
        ]
      },
      {
        id: 'seed-2',
        title: 'Build Daily Focus task list application',
        description: 'Create a premium, minimalist local application with dynamic subtask interactions and visual enhancements.',
        completed: false,
        expanded: true,
        subtasks: [
          { id: 'seed-sub-3', title: 'Code index.html structure', description: 'Write HTML skeleton with dialog cards and progress modules.', completed: true },
          { id: 'seed-sub-4', title: 'Design style.css glassmorphic dark mode', description: 'Use Outlines/Inter typography, animated gradients, and accordion lists.', completed: true },
          { id: 'seed-sub-5', title: 'Implement app.js state & storage logic', description: 'Connect actions, render items dynamically, and bind localStorage.', completed: false }
        ]
      }
    ];
    state.pomodoro = {
      taskId: null,
      subtaskId: null,
      duration: POMODORO_DEFAULT_DURATION,
      timeLeft: POMODORO_DEFAULT_DURATION,
      isRunning: false,
      lastUpdated: null
    };
    state.theme = 'default';
    saveState();
  }

  // Apply visual theme
  applyTheme(state.theme);
}

// Apply visual theme class to document body
function applyTheme(themeName) {
  // Clear other themes
  document.body.className = '';
  if (themeName && themeName !== 'default') {
    document.body.classList.add('theme-' + themeName);
  }

  // Update theme option active class
  themeOptionCards.forEach(card => {
    const cardTheme = card.getAttribute('data-theme');
    if (cardTheme === themeName) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  });
}

// Save state to localStorage
function saveState() {
  if (state.pomodoro) {
    state.pomodoro.lastUpdated = Date.now();
  }
  localStorage.setItem('daily_focus_state', JSON.stringify(state));
}

// Register all UI Event listeners
function registerEventListeners() {
  // Task creator expand/collapse
  inputTaskTitle.addEventListener('focus', () => {
    formCollapsible.classList.add('expanded');
  });

  btnCancelTask.addEventListener('click', () => {
    collapseTaskForm();
  });

  // Submit high-level task
  formNewTask.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = inputTaskTitle.value.trim();
    const desc = textareaTaskDesc.value.trim();
    if (!title) return;

    const newTask = {
      id: generateId(),
      title,
      description: desc,
      completed: false,
      expanded: false,
      subtasks: []
    };

    state.tasks.unshift(newTask);
    saveState();
    render();
    collapseTaskForm();
  });

  // Filter Buttons
  filterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      state.filter = e.target.getAttribute('data-filter');
      render();
    });
  });

  // Start New Day modal actions
  btnNewDay.addEventListener('click', () => openModal(modalNewDay));

  // Theme selector modal actions
  btnThemeSelector.addEventListener('click', () => openModal(modalThemeSelector));

  // Theme option clicks
  themeOptionCards.forEach(card => {
    card.addEventListener('click', () => {
      const selectedTheme = card.getAttribute('data-theme');
      state.theme = selectedTheme;
      saveState();
      applyTheme(selectedTheme);
      closeModal(modalThemeSelector);
    });
  });
  
  btnCarryOver.addEventListener('click', () => {
    // Keep incomplete tasks, discard completed ones
    state.tasks = state.tasks
      .filter(t => !t.completed)
      .map(t => {
        // Also filter out completed subtasks within kept tasks, keeping them fresh
        t.subtasks = t.subtasks.filter(st => !st.completed);
        t.expanded = false; // collapse on new day start
        return t;
      });
    saveState();
    closeModal(modalNewDay);
    render();
  });

  btnClearAll.addEventListener('click', () => {
    state.tasks = [];
    saveState();
    closeModal(modalNewDay);
    render();
  });

  // Generic modal close buttons
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-close');
      closeModal(document.getElementById(targetId));
    });
  });

  // Close modals clicking outside card
  window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      closeModal(e.target);
    }
  });

  // Handle Edit Task Form Submit
  formEditTask.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = editItemType.value;
    const taskId = editTaskId.value;
    const subtaskId = editSubtaskId.value;
    const newTitle = editTitleInput.value.trim();
    const newDesc = editDescTextarea.value.trim();

    if (!newTitle) return;

    if (type === 'task') {
      const task = state.tasks.find(t => t.id === taskId);
      if (task) {
        task.title = newTitle;
        task.description = newDesc;
      }
    } else if (type === 'subtask') {
      const task = state.tasks.find(t => t.id === taskId);
      if (task) {
        const subtask = task.subtasks.find(st => st.id === subtaskId);
        if (subtask) {
          subtask.title = newTitle;
          subtask.description = newDesc;
        }
      }
    }

    saveState();
    closeModal(modalEditTask);
    render();
  });

  // Handle Add Subtask Form Submit
  formAddSubtask.addEventListener('submit', (e) => {
    e.preventDefault();
    const parentId = subtaskParentId.value;
    const title = inputSubtaskTitle.value.trim();
    const desc = textareaSubtaskDesc.value.trim();

    if (!title) return;

    const task = state.tasks.find(t => t.id === parentId);
    if (task) {
      task.subtasks.push({
        id: generateId(),
        title,
        description: desc,
        completed: false
      });
      // Automatically expand subtask list when a subtask is added
      task.expanded = true;
      
      // Since a new subtask is added to a potentially completed task, it becomes incomplete
      if (task.completed) {
        task.completed = false;
      }
    }

    saveState();
    closeModal(modalAddSubtask);
    render();
  });

  // Pomodoro Controls
  btnPomodoroPlayPause.addEventListener('click', togglePlayPause);
  btnPomodoroStop.addEventListener('click', stopSession);
  btnClosePomodoro.addEventListener('click', stopSession);

  // Pomodoro Modal buttons
  btnPomodoroCompleteYes.addEventListener('click', () => handleSessionComplete(true));
  btnPomodoroCompleteNo.addEventListener('click', () => handleSessionComplete(false));
}

// Helpers for opening and closing modals
function openModal(modal) {
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
  modal.classList.remove('active');
  document.body.style.overflow = '';
  // Reset forms
  const form = modal.querySelector('form');
  if (form) form.reset();
}

function collapseTaskForm() {
  formNewTask.reset();
  formCollapsible.classList.remove('expanded');
}

// Generate random short ID
function generateId() {
  return 'id_' + Math.random().toString(36).substr(2, 9);
}

// Main Render Loop
function render() {
  renderTasks();
  updateProgressAndStats();
  updatePomodoroUI();
}

// Update the statistics cards and the progress circle
function updateProgressAndStats() {
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter(t => t.completed).length;

  let totalSubtasks = 0;
  let completedSubtasks = 0;

  state.tasks.forEach(t => {
    totalSubtasks += t.subtasks.length;
    completedSubtasks += t.subtasks.filter(st => st.completed).length;
  });

  // Calculate percentage progress using the task-average strategy:
  // Each task gets a progress value between 0 and 1.
  // If no subtasks: 1 if completed, 0 if not.
  // If subtasks: completedSubtasks / totalSubtasks.
  let overallPercent = 0;
  if (totalTasks > 0) {
    let sumProgress = 0;
    state.tasks.forEach(t => {
      if (t.subtasks.length === 0) {
        sumProgress += t.completed ? 1 : 0;
      } else {
        const completedSub = t.subtasks.filter(st => st.completed).length;
        sumProgress += completedSub / t.subtasks.length;
      }
    });
    overallPercent = Math.round((sumProgress / totalTasks) * 100);
  }

  // Update UI text values
  statTasksCount.textContent = `${completedTasks}/${totalTasks}`;
  statSubtasksCount.textContent = `${completedSubtasks}/${totalSubtasks}`;
  statBar.style.width = `${overallPercent}%`;
  progressPercent.textContent = `${overallPercent}%`;

  // Animate circular progress ring
  const strokeDashoffset = CIRCLE_CIRCUMFERENCE - (overallPercent / 100) * CIRCLE_CIRCUMFERENCE;
  progressCircle.style.strokeDashoffset = strokeDashoffset;
}

// Render the task cards tree
function renderTasks() {
  const emptyState = document.getElementById('empty-state');
  
  // Filter tasks
  let filteredTasks = state.tasks;
  if (state.filter === 'active') {
    filteredTasks = state.tasks.filter(t => !t.completed);
  } else if (state.filter === 'completed') {
    filteredTasks = state.tasks.filter(t => t.completed);
  }

  tasksListEl.innerHTML = '';

  if (filteredTasks.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';

  filteredTasks.forEach(task => {
    const card = createTaskCardDOM(task);
    tasksListEl.appendChild(card);
  });
}

// Create DOM elements for a High Level Task Card
function createTaskCardDOM(task) {
  const card = document.createElement('div');
  card.className = `task-card glass-panel ${task.completed ? 'completed-task' : ''}`;
  card.id = task.id;

  // Header info calculations
  const totalSub = task.subtasks.length;
  const completedSub = task.subtasks.filter(st => st.completed).length;
  const hasSubtasks = totalSub > 0;

  // Build high level task layout
  card.innerHTML = `
    <div class="task-main-row">
      <div class="checkbox-wrapper">
        <button class="btn-checkbox ${task.completed ? 'checked' : ''}" data-action="toggle-complete">
          <i class="fa-solid fa-check"></i>
        </button>
      </div>
      <div class="task-content">
        <span class="task-title-text">${escapeHTML(task.title)}</span>
        ${task.description ? `<p class="task-desc-text">${escapeHTML(task.description)}</p>` : ''}
        ${hasSubtasks ? `
          <div class="subtasks-counter-badge">
            <i class="fa-solid fa-code-branch"></i> ${completedSub}/${totalSub} subtasks
          </div>
        ` : ''}
      </div>
      <div class="task-actions">
        <button class="action-btn focus-btn ${state.pomodoro && state.pomodoro.taskId === task.id && !state.pomodoro.subtaskId && state.pomodoro.isRunning ? 'active-focus-timer' : ''}" data-action="start-focus" title="Start Focus Session (20m)">
          <i class="fa-solid fa-stopwatch"></i>
        </button>
        <button class="action-btn" data-action="add-subtask" title="Add Subtask">
          <i class="fa-solid fa-plus"></i>
        </button>
        <button class="action-btn" data-action="edit" title="Edit Task">
          <i class="fa-regular fa-pen-to-square"></i>
        </button>
        <button class="action-btn delete-btn" data-action="delete" title="Delete Task">
          <i class="fa-regular fa-trash-can"></i>
        </button>
        ${hasSubtasks ? `
          <button class="action-btn expand-btn ${task.expanded ? 'rotated' : ''}" data-action="toggle-expand" title="Expand Subtasks">
            <i class="fa-solid fa-chevron-down"></i>
          </button>
        ` : ''}
      </div>
    </div>
    
    <!-- Subtask panel accordion -->
    <div class="subtasks-panel ${task.expanded ? 'expanded' : ''}">
      <div class="subtasks-panel-header">
        <span class="subtasks-panel-title">Subtasks Checklist</span>
      </div>
      <div class="subtask-items-list">
        <!-- Subtasks injected dynamically below -->
      </div>
    </div>
  `;

  // Inject subtasks if they exist
  if (hasSubtasks) {
    const listContainer = card.querySelector('.subtask-items-list');
    task.subtasks.forEach(subtask => {
      const subtaskItem = createSubtaskDOM(task.id, subtask);
      listContainer.appendChild(subtaskItem);
    });
  }

  // Bind Actions inside the card
  // Start focus session
  card.querySelector('[data-action="start-focus"]').addEventListener('click', () => {
    startFocusSession(task.id, null);
  });

  // Checkbox toggle
  card.querySelector('[data-action="toggle-complete"]').addEventListener('click', () => {
    toggleTaskCompletion(task.id);
  });

  // Add subtask
  card.querySelector('[data-action="add-subtask"]').addEventListener('click', () => {
    subtaskParentId.value = task.id;
    openModal(modalAddSubtask);
  });

  // Edit task
  card.querySelector('[data-action="edit"]').addEventListener('click', () => {
    editItemType.value = 'task';
    editTaskId.value = task.id;
    editSubtaskId.value = '';
    editTitleInput.value = task.title;
    editDescTextarea.value = task.description || '';
    openModal(modalEditTask);
  });

  // Delete task
  card.querySelector('[data-action="delete"]').addEventListener('click', () => {
    deleteTaskWithAnimation(card, task.id);
  });

  // Expand accordion
  if (hasSubtasks) {
    card.querySelector('[data-action="toggle-expand"]').addEventListener('click', () => {
      task.expanded = !task.expanded;
      saveState();
      
      const panel = card.querySelector('.subtasks-panel');
      const expandBtn = card.querySelector('.expand-btn');
      
      if (task.expanded) {
        panel.classList.add('expanded');
        expandBtn.classList.add('rotated');
      } else {
        panel.classList.remove('expanded');
        expandBtn.classList.remove('rotated');
      }
    });
  }

  return card;
}

// Create DOM elements for a Subtask Item row
function createSubtaskDOM(parentId, subtask) {
  const item = document.createElement('div');
  item.className = `subtask-item ${subtask.completed ? 'completed-subtask' : ''}`;
  item.id = subtask.id;

  item.innerHTML = `
    <div class="checkbox-wrapper">
      <button class="btn-checkbox ${subtask.completed ? 'checked' : ''}" data-action="toggle-subtask">
        <i class="fa-solid fa-check"></i>
      </button>
    </div>
    <div class="task-content">
      <span class="subtask-title-text">${escapeHTML(subtask.title)}</span>
      ${subtask.description ? `<p class="subtask-desc-text">${escapeHTML(subtask.description)}</p>` : ''}
    </div>
    <div class="task-actions">
      <button class="action-btn focus-btn ${state.pomodoro && state.pomodoro.subtaskId === subtask.id && state.pomodoro.isRunning ? 'active-focus-timer' : ''}" data-action="start-focus-subtask" title="Start Focus Session (20m)">
        <i class="fa-solid fa-stopwatch"></i>
      </button>
      <button class="action-btn" data-action="edit-subtask" title="Edit Subtask">
        <i class="fa-regular fa-pen-to-square"></i>
      </button>
      <button class="action-btn delete-btn" data-action="delete-subtask" title="Delete Subtask">
        <i class="fa-regular fa-trash-can"></i>
      </button>
    </div>
  `;

  // Bind subtask checkbox toggle
  item.querySelector('[data-action="start-focus-subtask"]').addEventListener('click', () => {
    startFocusSession(parentId, subtask.id);
  });

  item.querySelector('[data-action="toggle-subtask"]').addEventListener('click', () => {
    toggleSubtaskCompletion(parentId, subtask.id);
  });

  // Edit subtask
  item.querySelector('[data-action="edit-subtask"]').addEventListener('click', () => {
    editItemType.value = 'subtask';
    editTaskId.value = parentId;
    editSubtaskId.value = subtask.id;
    editTitleInput.value = subtask.title;
    editDescTextarea.value = subtask.description || '';
    openModal(modalEditTask);
  });

  // Delete subtask
  item.querySelector('[data-action="delete-subtask"]').addEventListener('click', () => {
    deleteSubtask(parentId, subtask.id);
  });

  return item;
}

// Action operations implementation

// Toggle completion of parent task
function toggleTaskCompletion(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    
    // Cascading effect: If parent completes, mark all subtasks complete.
    // If parent is unchecked, mark subtasks unchecked.
    task.subtasks.forEach(st => {
      st.completed = task.completed;
    });
    
    saveState();
    render();
  }
}

// Toggle completion of subtask
function toggleSubtaskCompletion(parentId, subtaskId) {
  const task = state.tasks.find(t => t.id === parentId);
  if (task) {
    const subtask = task.subtasks.find(st => st.id === subtaskId);
    if (subtask) {
      subtask.completed = !subtask.completed;
      
      // Cascading effect: If all subtasks are complete, check the parent task.
      // If any subtask is incomplete, uncheck the parent task.
      const allCompleted = task.subtasks.every(st => st.completed);
      task.completed = allCompleted;
      
      saveState();
      render();
    }
  }
}

// Delete parent task with shrink animation
function deleteTaskWithAnimation(cardElement, taskId) {
  cardElement.classList.add('fade-out');
  
  // Wait for CSS animation to finish
  cardElement.addEventListener('animationend', () => {
    state.tasks = state.tasks.filter(t => t.id !== taskId);
    saveState();
    render();
  });
}

// Delete subtask
function deleteSubtask(parentId, subtaskId) {
  const task = state.tasks.find(t => t.id === parentId);
  if (task) {
    task.subtasks = task.subtasks.filter(st => st.id !== subtaskId);
    
    // Recalculate parent completion if list of subtasks changed
    if (task.subtasks.length > 0) {
      task.completed = task.subtasks.every(st => st.completed);
    } else {
      // If last subtask deleted, parent task reverts to its own completion state,
      // which we keep as-is or default to current.
    }
    
    saveState();
    render();
  }
}

// Helper to escape HTML characters for security
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Pomodoro Timer Functions

function startFocusSession(taskId, subtaskId) {
  // Clear any existing interval
  if (pomodoroInterval) {
    clearInterval(pomodoroInterval);
    pomodoroInterval = null;
  }

  // Set state
  state.pomodoro.taskId = taskId;
  state.pomodoro.subtaskId = subtaskId;
  state.pomodoro.duration = POMODORO_DEFAULT_DURATION;
  state.pomodoro.timeLeft = POMODORO_DEFAULT_DURATION;
  state.pomodoro.isRunning = true;

  // Render immediately to show the panel
  render();
  saveState();

  // Start ticking
  startCountdownInterval();
}

function startCountdownInterval() {
  if (pomodoroInterval) {
    clearInterval(pomodoroInterval);
  }
  pomodoroTickCount = 0; // Reset throttle counter on each new countdown start
  pomodoroInterval = setInterval(tick, 1000);
}

function tick() {
  if (!state.pomodoro.isRunning) return;

  if (state.pomodoro.timeLeft > 0) {
    state.pomodoro.timeLeft--;
    pomodoroTickCount++;
    // Throttle localStorage writes: only persist every 30 seconds during
    // active countdown. The UI still updates every second. On pause, stop,
    // or completion, saveState() is still called immediately.
    if (pomodoroTickCount % 30 === 0) {
      saveState();
    }
    updatePomodoroUI();
  } else {
    // Time's up!
    state.pomodoro.isRunning = false;
    if (pomodoroInterval) {
      clearInterval(pomodoroInterval);
      pomodoroInterval = null;
    }
    saveState();
    updatePomodoroUI();
    
    // Play chime sound & open modal
    playAudioChime();
    triggerPomodoroCompletion();
  }
}

function togglePlayPause() {
  if (!state.pomodoro.taskId) return;

  state.pomodoro.isRunning = !state.pomodoro.isRunning;
  saveState();

  if (state.pomodoro.isRunning) {
    startCountdownInterval();
  } else {
    if (pomodoroInterval) {
      clearInterval(pomodoroInterval);
      pomodoroInterval = null;
    }
  }
  render(); // Updates buttons and ticker states
}

function stopSession() {
  state.pomodoro.taskId = null;
  state.pomodoro.subtaskId = null;
  state.pomodoro.isRunning = false;
  state.pomodoro.timeLeft = POMODORO_DEFAULT_DURATION;
  
  if (pomodoroInterval) {
    clearInterval(pomodoroInterval);
    pomodoroInterval = null;
  }

  // Restore browser tab title
  document.title = "Daily Focus | Minimalist Task List";

  saveState();
  render();
}

function triggerPomodoroCompletion() {
  // Find task or subtask title
  let focusTitle = "Active Item";
  const task = state.tasks.find(t => t.id === state.pomodoro.taskId);
  if (task) {
    if (state.pomodoro.subtaskId) {
      const subtask = task.subtasks.find(st => st.id === state.pomodoro.subtaskId);
      if (subtask) {
        focusTitle = subtask.title;
      }
    } else {
      focusTitle = task.title;
    }
  }

  pomodoroPromptTaskTitle.textContent = focusTitle;
  openModal(modalPomodoroComplete);
}

function handleSessionComplete(isCompleted) {
  closeModal(modalPomodoroComplete);

  const taskId = state.pomodoro.taskId;
  const subtaskId = state.pomodoro.subtaskId;

  if (isCompleted && taskId) {
    if (subtaskId) {
      // Complete subtask
      const task = state.tasks.find(t => t.id === taskId);
      if (task) {
        const subtask = task.subtasks.find(st => st.id === subtaskId);
        if (subtask) {
          subtask.completed = true;
          // Cascade check to parent
          const allCompleted = task.subtasks.every(st => st.completed);
          task.completed = allCompleted;
        }
      }
    } else {
      // Complete main task
      const task = state.tasks.find(t => t.id === taskId);
      if (task) {
        task.completed = true;
        // Cascade to all subtasks
        task.subtasks.forEach(st => {
          st.completed = true;
        });
      }
    }
  }

  // Return to base state
  stopSession();
}

function updatePomodoroUI() {
  if (!state.pomodoro.taskId) {
    pomodoroPanel.style.display = 'none';
    pomodoroPanel.classList.remove('active', 'ticking');
    document.title = "Daily Focus | Minimalist Task List";
    return;
  }

  // Find active task/subtask title
  let focusTitle = "No Active Task";
  const task = state.tasks.find(t => t.id === state.pomodoro.taskId);
  if (task) {
    if (state.pomodoro.subtaskId) {
      const subtask = task.subtasks.find(st => st.id === state.pomodoro.subtaskId);
      if (subtask) {
        focusTitle = `${task.title} > ${subtask.title}`;
      }
    } else {
      focusTitle = task.title;
    }
  }

  pomodoroTaskTitle.textContent = focusTitle;
  pomodoroTimerDisplay.textContent = formatTime(state.pomodoro.timeLeft);
  
  // Calculate percentage and update bar width
  const percent = (state.pomodoro.timeLeft / state.pomodoro.duration) * 100;
  pomodoroProgressBar.style.width = `${percent}%`;

  // Update document tab title
  const formattedTime = formatTime(state.pomodoro.timeLeft);
  if (state.pomodoro.isRunning) {
    document.title = `(${formattedTime}) Focus Session`;
    pomodoroPanel.classList.add('ticking');
  } else {
    document.title = `[Paused] (${formattedTime})`;
    pomodoroPanel.classList.remove('ticking');
  }

  // Update play/pause button icon & text
  if (state.pomodoro.isRunning) {
    btnPomodoroPlayPause.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
    btnPomodoroPlayPause.className = 'btn btn-primary btn-pomodoro-play';
  } else {
    btnPomodoroPlayPause.innerHTML = '<i class="fa-solid fa-play"></i> Resume';
    btnPomodoroPlayPause.className = 'btn btn-primary btn-pomodoro-play';
  }

  // Display panel
  pomodoroPanel.style.display = 'flex';
  // Allow transitions to take effect
  setTimeout(() => {
    pomodoroPanel.classList.add('active');
  }, 10);
}

// Play a pleasant chime sound synthesized using the Web Audio API
function playAudioChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Play a dual-tone chime (ding-dong)
    // Note 1 (Ding): High pitch
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
    gain1.gain.setValueAtTime(0, ctx.currentTime);
    gain1.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.6);

    // Note 2 (Dong): Play slightly delayed, lower pitch
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, ctx.currentTime + 0.35); // E5 note
    gain2.gain.setValueAtTime(0, ctx.currentTime + 0.35);
    gain2.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.4);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    
    osc2.start(ctx.currentTime + 0.35);
    osc2.stop(ctx.currentTime + 1.2);
  } catch (e) {
    console.warn("Audio chime failed to play:", e);
  }
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
