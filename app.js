const STORAGE_KEY = "todo-app.tasks.v2";
const THEME_KEY = "todo-app.theme.v1";

window.__dailyFocusAppLoaded = true;

const PRIORITY_ORDER = {
  high: 1,
  medium: 2,
  low: 3,
};

const VALID_PRIORITIES = ["high", "medium", "low"];
const VALID_CATEGORIES = ["personal", "work", "study", "health", "errand"];

const elements = {
  todayLabel: document.querySelector("#todayLabel"),
  taskForm: document.querySelector("#taskForm"),
  taskInput: document.querySelector("#taskInput"),
  dueDate: document.querySelector("#dueDate"),
  priority: document.querySelector("#priority"),
  category: document.querySelector("#category"),
  searchInput: document.querySelector("#searchInput"),
  sortSelect: document.querySelector("#sortSelect"),
  taskList: document.querySelector("#taskList"),
  emptyState: document.querySelector("#emptyState"),
  totalTasks: document.querySelector("#totalTasks"),
  activeTasks: document.querySelector("#activeTasks"),
  doneTasks: document.querySelector("#doneTasks"),
  overdueTasks: document.querySelector("#overdueTasks"),
  progressText: document.querySelector("#progressText"),
  progressBar: document.querySelector("#progressBar"),
  completeAll: document.querySelector("#completeAll"),
  clearCompleted: document.querySelector("#clearCompleted"),
  themeToggle: document.querySelector("#themeToggle"),
  filterButtons: document.querySelectorAll(".filter-button"),
  editDialog: document.querySelector("#editDialog"),
  editForm: document.querySelector("#editForm"),
  editTitle: document.querySelector("#editTitle"),
  editDueDate: document.querySelector("#editDueDate"),
  editPriority: document.querySelector("#editPriority"),
  editCategory: document.querySelector("#editCategory"),
  closeDialog: document.querySelector("#closeDialog"),
  cancelEdit: document.querySelector("#cancelEdit"),
  toast: document.querySelector("#toast"),
};

let tasks = loadTasks();
let currentFilter = "all";
let currentSort = "smart";
let searchTerm = "";
let editingTaskId = null;
let toastTimer = null;

setTodayLabel();
setTheme(loadTheme());
bindEvents();
render();

function bindEvents() {
  elements.taskForm.addEventListener("submit", addTask);
  elements.searchInput.addEventListener("input", handleSearch);
  elements.sortSelect.addEventListener("change", handleSort);
  elements.completeAll.addEventListener("click", completeAllActiveTasks);
  elements.clearCompleted.addEventListener("click", clearCompletedTasks);
  elements.themeToggle.addEventListener("click", toggleTheme);
  elements.taskList.addEventListener("change", handleTaskToggle);
  elements.taskList.addEventListener("click", handleTaskAction);
  elements.editForm.addEventListener("submit", saveEditedTask);
  elements.closeDialog.addEventListener("click", closeEditDialog);
  elements.cancelEdit.addEventListener("click", closeEditDialog);

  elements.filterButtons.forEach((button) => {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  });
}

function addTask(event) {
  event.preventDefault();

  const title = elements.taskInput.value.trim();

  if (!title) {
    elements.taskInput.focus();
    return;
  }

  tasks.unshift({
    id: createTaskId(),
    title,
    completed: false,
    dueDate: elements.dueDate.value,
    priority: elements.priority.value,
    category: elements.category.value,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  elements.taskForm.reset();
  elements.priority.value = "medium";
  elements.category.value = "personal";
  elements.taskInput.focus();
  saveAndRender("Task added");
}

function handleSearch() {
  searchTerm = elements.searchInput.value.trim().toLowerCase();
  render();
}

function handleSort() {
  currentSort = elements.sortSelect.value;
  render();
}

function setFilter(filter) {
  currentFilter = filter;

  elements.filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === filter);
  });

  render();
}

function completeAllActiveTasks() {
  let changed = false;

  tasks = tasks.map((task) => {
    if (task.completed) return task;

    changed = true;
    return {
      ...task,
      completed: true,
      updatedAt: new Date().toISOString(),
    };
  });

  if (changed) {
    saveAndRender("All active tasks completed");
  }
}

function clearCompletedTasks() {
  const completedCount = tasks.filter((task) => task.completed).length;

  if (completedCount === 0) return;

  tasks = tasks.filter((task) => !task.completed);
  saveAndRender("Completed tasks cleared");
}

function handleTaskToggle(event) {
  const checkbox = event.target.closest("[data-action='toggle']");

  if (!checkbox) return;

  const task = findTask(checkbox.dataset.id);

  if (!task) return;

  task.completed = checkbox.checked;
  task.updatedAt = new Date().toISOString();
  saveAndRender(task.completed ? "Task completed" : "Task reopened");
}

function handleTaskAction(event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const task = findTask(button.dataset.id);

  if (!task) return;

  if (button.dataset.action === "edit") {
    openEditDialog(task);
    return;
  }

  if (button.dataset.action === "delete") {
    tasks = tasks.filter((item) => item.id !== task.id);
    saveAndRender("Task deleted");
  }
}

function openEditDialog(task) {
  editingTaskId = task.id;
  elements.editTitle.value = task.title;
  elements.editDueDate.value = task.dueDate;
  elements.editPriority.value = task.priority;
  elements.editCategory.value = task.category;

  if (typeof elements.editDialog.showModal === "function") {
    elements.editDialog.showModal();
  } else {
    elements.editDialog.setAttribute("open", "");
  }

  elements.editTitle.focus();
}

function saveEditedTask(event) {
  event.preventDefault();

  const task = findTask(editingTaskId);
  const title = elements.editTitle.value.trim();

  if (!task || !title) {
    elements.editTitle.focus();
    return;
  }

  task.title = title;
  task.dueDate = elements.editDueDate.value;
  task.priority = elements.editPriority.value;
  task.category = elements.editCategory.value;
  task.updatedAt = new Date().toISOString();

  closeEditDialog();
  saveAndRender("Task updated");
}

function closeEditDialog() {
  editingTaskId = null;

  if (elements.editDialog.open && typeof elements.editDialog.close === "function") {
    elements.editDialog.close();
  } else {
    elements.editDialog.removeAttribute("open");
  }
}

function toggleTheme() {
  const nextTheme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
  localStorage.setItem(THEME_KEY, nextTheme);
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  elements.themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
}

function loadTheme() {
  const storedTheme = localStorage.getItem(THEME_KEY);

  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function loadTasks() {
  const storedTasks =
    localStorage.getItem(STORAGE_KEY) ||
    localStorage.getItem("todo-app.tasks.v1");

  if (!storedTasks) return [];

  try {
    const parsedTasks = JSON.parse(storedTasks);

    if (!Array.isArray(parsedTasks)) return [];

    return parsedTasks.map(normalizeTask);
  } catch {
    return [];
  }
}

function normalizeTask(task) {
  const now = new Date().toISOString();
  const priority = VALID_PRIORITIES.includes(task.priority)
    ? task.priority
    : "medium";
  const category = VALID_CATEGORIES.includes(task.category)
    ? task.category
    : "personal";

  return {
    id: String(task.id || createTaskId()),
    title: String(task.title || "Untitled task").trim(),
    completed: Boolean(task.completed),
    dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
    priority,
    category,
    createdAt: task.createdAt || now,
    updatedAt: task.updatedAt || now,
  };
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function saveAndRender(message) {
  saveTasks();
  render();

  if (message) {
    showToast(message);
  }
}

function findTask(id) {
  return tasks.find((task) => task.id === id);
}

function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getVisibleTasks() {
  return tasks
    .filter(matchesFilter)
    .filter(matchesSearch)
    .sort(sortTasks);
}

function matchesFilter(task) {
  if (currentFilter === "active") return !task.completed;
  if (currentFilter === "completed") return task.completed;
  if (currentFilter === "today") return isDueToday(task);
  if (currentFilter === "overdue") return isOverdue(task);
  return true;
}

function matchesSearch(task) {
  if (!searchTerm) return true;

  return [task.title, task.priority, task.category, formatDueDate(task.dueDate)]
    .join(" ")
    .toLowerCase()
    .includes(searchTerm);
}

function sortTasks(a, b) {
  if (currentSort === "az") {
    return a.title.localeCompare(b.title);
  }

  if (currentSort === "newest") {
    return new Date(b.createdAt) - new Date(a.createdAt);
  }

  if (currentSort === "oldest") {
    return new Date(a.createdAt) - new Date(b.createdAt);
  }

  if (currentSort === "priority") {
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  }

  if (currentSort === "due") {
    return compareDueDate(a, b);
  }

  if (a.completed !== b.completed) {
    return Number(a.completed) - Number(b.completed);
  }

  if (isOverdue(a) !== isOverdue(b)) {
    return Number(isOverdue(b)) - Number(isOverdue(a));
  }

  const dueComparison = compareDueDate(a, b);

  if (dueComparison !== 0) return dueComparison;

  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
}

function compareDueDate(a, b) {
  const aDue = a.dueDate || "9999-12-31";
  const bDue = b.dueDate || "9999-12-31";
  return aDue.localeCompare(bDue);
}

function render() {
  const visibleTasks = getVisibleTasks();
  const completedCount = tasks.filter((task) => task.completed).length;
  const activeCount = tasks.length - completedCount;
  const overdueCount = tasks.filter(isOverdue).length;
  const progress = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  elements.totalTasks.textContent = tasks.length;
  elements.activeTasks.textContent = activeCount;
  elements.doneTasks.textContent = completedCount;
  elements.overdueTasks.textContent = overdueCount;
  elements.progressText.textContent = `${progress}%`;
  elements.progressBar.style.width = `${progress}%`;
  elements.completeAll.disabled = activeCount === 0;
  elements.clearCompleted.disabled = completedCount === 0;

  elements.taskList.replaceChildren();
  elements.emptyState.classList.toggle("visible", visibleTasks.length === 0);

  visibleTasks.forEach((task) => {
    elements.taskList.append(createTaskElement(task));
  });
}

function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = `task-card priority-${task.priority}${task.completed ? " completed" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.className = "complete-check";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.dataset.action = "toggle";
  checkbox.dataset.id = task.id;
  checkbox.ariaLabel = `Mark ${task.title} ${task.completed ? "active" : "complete"}`;

  const content = document.createElement("div");
  content.className = "task-content";

  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-meta";
  meta.append(
    createPill(capitalize(task.priority), `priority-${task.priority}`),
    createPill(capitalize(task.category), "")
  );

  if (task.dueDate) {
    meta.append(createPill(formatDueDate(task.dueDate), getDatePillClass(task)));
  }

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editButton = createActionButton("Edit", "edit", task);
  const deleteButton = createActionButton("Delete", "delete", task);
  deleteButton.classList.add("danger");

  content.append(title, meta);
  actions.append(editButton, deleteButton);
  item.append(checkbox, content, actions);

  return item;
}

function createActionButton(label, action, task) {
  const button = document.createElement("button");
  button.className = "icon-text-button";
  button.type = "button";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = task.id;
  button.ariaLabel = `${label} ${task.title}`;
  return button;
}

function createPill(text, modifierClass) {
  const pill = document.createElement("span");
  pill.className = modifierClass ? `pill ${modifierClass}` : "pill";
  pill.textContent = text;
  return pill;
}

function getDatePillClass(task) {
  if (isOverdue(task)) return "overdue";
  if (isDueToday(task)) return "today";
  return "";
}

function setTodayLabel() {
  elements.todayLabel.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatDueDate(value) {
  if (!value) return "No date";

  const date = new Date(`${value}T00:00:00`);

  if (value === getTodayKey()) return "Today";
  if (value === getTomorrowKey()) return "Tomorrow";

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

function isDueToday(task) {
  return !task.completed && task.dueDate === getTodayKey();
}

function isOverdue(task) {
  return !task.completed && Boolean(task.dueDate) && task.dueDate < getTodayKey();
}

function getTodayKey() {
  return toDateKey(new Date());
}

function getTomorrowKey() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toDateKey(tomorrow);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");

  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("visible");
  }, 1800);
}
