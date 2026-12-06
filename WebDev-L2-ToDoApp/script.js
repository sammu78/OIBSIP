const STORAGE_KEY = 'oibsip_todo_tasks_v1';

function createTaskObject(text, now = new Date()) {
  const trimmed = String(text).trim();
  if (!trimmed) {
    return null;
  }
  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    text: trimmed,
    completed: false,
    createdAt: now.toISOString(),
    completedAt: null,
  };
}

function toggleTaskStatus(tasks, id, now = new Date()) {
  return tasks.map((task) => {
    if (task.id !== id) {
      return task;
    }
    const nextCompleted = !task.completed;
    return {
      ...task,
      completed: nextCompleted,
      completedAt: nextCompleted ? now.toISOString() : null,
    };
  });
}

function updateTaskText(tasks, id, nextText) {
  const trimmed = String(nextText).trim();
  if (!trimmed) {
    return tasks;
  }
  return tasks.map((task) => (task.id === id ? { ...task, text: trimmed } : task));
}

function removeTaskById(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

function formatTimestamp(isoString) {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

if (typeof document !== 'undefined') {
  const taskForm = document.getElementById('taskForm');
  const taskInput = document.getElementById('taskInput');
  const inputError = document.getElementById('inputError');
  const pendingList = document.getElementById('pendingList');
  const completedList = document.getElementById('completedList');
  const pendingCount = document.getElementById('pendingCount');
  const completedCount = document.getElementById('completedCount');
  const pendingEmpty = document.getElementById('pendingEmpty');
  const completedEmpty = document.getElementById('completedEmpty');
  const clearCompletedBtn = document.getElementById('clearCompletedBtn');

  let tasks = loadTasks();
  let editingTaskId = null;

  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        return [];
      }
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function buildTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' completed' : ''}`;

    if (editingTaskId === task.id) {
      const editRow = document.createElement('div');
      editRow.className = 'edit-row';

      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'edit-input';
      editInput.value = task.text;
      editInput.maxLength = 160;
      editInput.setAttribute('aria-label', 'Edit task text');

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'action-btn save';
      saveBtn.textContent = 'Save';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'action-btn';
      cancelBtn.textContent = 'Cancel';

      const commitEdit = () => {
        const nextValue = editInput.value.trim();
        if (!nextValue) {
          inputError.textContent = 'Task text cannot be empty.';
          editInput.focus();
          return;
        }
        inputError.textContent = '';
        tasks = updateTaskText(tasks, task.id, nextValue);
        editingTaskId = null;
        saveTasks();
        render();
      };

      saveBtn.addEventListener('click', commitEdit);
      cancelBtn.addEventListener('click', () => {
        editingTaskId = null;
        inputError.textContent = '';
        render();
      });
      editInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commitEdit();
        } else if (event.key === 'Escape') {
          editingTaskId = null;
          render();
        }
      });

      editRow.append(editInput, saveBtn, cancelBtn);
      li.appendChild(editRow);
      queueMicrotask(() => editInput.focus());
      return li;
    }

    const topRow = document.createElement('div');
    topRow.className = 'task-top';

    const label = document.createElement('label');
    label.className = 'task-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute(
      'aria-label',
      task.completed ? `Mark "${task.text}" pending` : `Mark "${task.text}" complete`
    );
    checkbox.addEventListener('change', () => {
      tasks = toggleTaskStatus(tasks, task.id);
      saveTasks();
      render();
    });

    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = task.text;

    label.append(checkbox, textSpan);

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'action-btn';
    toggleBtn.textContent = task.completed ? 'Undo' : 'Mark Complete';
    toggleBtn.addEventListener('click', () => {
      tasks = toggleTaskStatus(tasks, task.id);
      saveTasks();
      render();
    });

    topRow.append(label, toggleBtn);

    const metaRow = document.createElement('div');
    metaRow.className = 'task-meta';

    const timeInfo = document.createElement('span');
    timeInfo.textContent = task.completed && task.completedAt
      ? `Added ${formatTimestamp(task.createdAt)} · Completed ${formatTimestamp(task.completedAt)}`
      : `Added ${formatTimestamp(task.createdAt)}`;

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'action-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      editingTaskId = task.id;
      render();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'action-btn delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => {
      tasks = removeTaskById(tasks, task.id);
      if (editingTaskId === task.id) {
        editingTaskId = null;
      }
      saveTasks();
      render();
    });

    actions.append(editBtn, deleteBtn);
    metaRow.append(timeInfo, actions);

    li.append(topRow, metaRow);
    return li;
  }

  function render() {
    pendingList.innerHTML = '';
    completedList.innerHTML = '';

    const pendingTasks = tasks.filter((t) => !t.completed);
    const completedTasks = tasks.filter((t) => t.completed);

    pendingCount.textContent = `${pendingTasks.length} pending`;
    completedCount.textContent = `${completedTasks.length} completed`;

    pendingEmpty.classList.toggle('hidden', pendingTasks.length > 0);
    completedEmpty.classList.toggle('hidden', completedTasks.length > 0);

    pendingTasks.forEach((task) => pendingList.appendChild(buildTaskElement(task)));
    completedTasks.forEach((task) => completedList.appendChild(buildTaskElement(task)));
  }

  taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const newTask = createTaskObject(taskInput.value);
    if (!newTask) {
      inputError.textContent = 'Please enter a task description before adding.';
      taskInput.focus();
      return;
    }

    inputError.textContent = '';
    tasks.unshift(newTask);
    taskInput.value = '';
    saveTasks();
    render();
    taskInput.focus();
  });

  clearCompletedBtn.addEventListener('click', () => {
    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    render();
  });

  render();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    createTaskObject,
    toggleTaskStatus,
    updateTaskText,
    removeTaskById,
  };
}
