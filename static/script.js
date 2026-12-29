
// ==========================================
// EVORIX - SMART TASK MANAGEMENT SYSTEM
// FINAL JAVASCRIPT
// ==========================================

// DOM ELEMENTS
const taskList = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskPriority = document.getElementById("taskPriority");
const taskDate = document.getElementById("taskDate");

const assistantInput = document.getElementById("assistantInput");
const assistantSend = document.getElementById("assistantSend");
const micBtn = document.getElementById("micBtn");
const voiceStatus = document.getElementById("voiceStatus");
const voiceToggleBtn = document.getElementById("voiceToggleBtn");

const analyticsPage = document.getElementById("analyticsPage");
const calendarPanel = document.getElementById("calendarPage");
const settingsPage = document.getElementById("settingsPage");

const addTaskBtn = document.getElementById("addTaskBtn");
const saveTaskBtn = document.getElementById("saveTaskBtn");

let allTasks = [];
let editingTaskId = null;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "No date";

    const parts = dateString.split("-");

    if (parts.length !== 3) return dateString;

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// ==========================================
// LIVE DATE AND TIME - INDIA
// ==========================================

function updateClock() {
    const now = new Date();

    const currentDate = getElement("currentDate");
    const liveClock = getElement("liveClock");

    if (currentDate) {
        currentDate.textContent =
            new Intl.DateTimeFormat("en-IN", {
                timeZone: "Asia/Kolkata",
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(now);
    }

    if (liveClock) {
        liveClock.textContent =
            new Intl.DateTimeFormat("en-IN", {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true
            }).format(now);
    }
}

updateClock();
setInterval(updateClock, 1000);

// ==========================================
// VOICE SETTINGS
// ==========================================

let voiceEnabled =
    localStorage.getItem("evorixVoice") !== "false";

function updateVoiceSettings() {
    if (voiceToggleBtn) {
        voiceToggleBtn.textContent = voiceEnabled
            ? "🔊 Voice: ON"
            : "🔇 Voice: OFF";

        voiceToggleBtn.classList.toggle("selected", voiceEnabled);
    }

    const settingsVoiceToggle = getElement("settingsVoiceToggle");

    if (settingsVoiceToggle) {
        settingsVoiceToggle.checked = voiceEnabled;
    }
}

function toggleVoice() {
    voiceEnabled = !voiceEnabled;

    localStorage.setItem("evorixVoice", String(voiceEnabled));

    if (!voiceEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    updateVoiceSettings();

    if (voiceStatus) {
        voiceStatus.textContent = voiceEnabled
            ? "Assistant voice enabled."
            : "Assistant voice disabled.";
    }

    setText(
        "settingsMessage",
        voiceEnabled ? "Voice enabled." : "Voice disabled."
    );
}

if (voiceToggleBtn) {
    voiceToggleBtn.addEventListener("click", toggleVoice);
}

const settingsVoiceToggle = getElement("settingsVoiceToggle");

if (settingsVoiceToggle) {
    settingsVoiceToggle.addEventListener("change", () => {
        voiceEnabled = settingsVoiceToggle.checked;

        localStorage.setItem("evorixVoice", String(voiceEnabled));

        if (!voiceEnabled && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }

        updateVoiceSettings();
    });
}

function speakResponse(message) {
    if (!voiceEnabled) return;
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 1;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}

updateVoiceSettings();

// ==========================================
// THEME SETTINGS
// ==========================================

function applyTheme(theme) {
    document.body.dataset.theme = theme;
    localStorage.setItem("evorixTheme", theme);

    const themeSelect = getElement("themeSelect");

    if (themeSelect) {
        themeSelect.value = theme;
    }
}

const savedTheme = localStorage.getItem("evorixTheme") || "dark";

applyTheme(savedTheme);

const themeSelect = getElement("themeSelect");

if (themeSelect) {
    themeSelect.addEventListener("change", () => {
        applyTheme(themeSelect.value);
        setText("settingsMessage", "Theme updated successfully.");
    });
}

// ==========================================
// PROFILE SETTINGS
// ==========================================

const profileName = getElement("profileName");

if (profileName) {
    profileName.value =
        localStorage.getItem("evorixProfileName") || "";
}

function saveSettings() {
    const name = profileName ? profileName.value.trim() : "";

    if (name) {
        localStorage.setItem("evorixProfileName", name);
    }

    const selectedTheme = themeSelect
        ? themeSelect.value
        : savedTheme;

    applyTheme(selectedTheme);

    if (settingsVoiceToggle) {
        voiceEnabled = settingsVoiceToggle.checked;
        localStorage.setItem("evorixVoice", String(voiceEnabled));
        updateVoiceSettings();
    }

    setText("settingsMessage", "Settings saved successfully!");

    const welcomeTitle = document.querySelector(".welcome-section h1");

    if (welcomeTitle && name) {
        welcomeTitle.textContent = `Welcome back, ${name}!`;
    }
}

const saveSettingsBtn = getElement("saveSettingsBtn");

if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener("click", saveSettings);
}

// ==========================================
// TASK SEARCH AND FILTER
// ==========================================

function createTaskToolbar() {
    if (!taskList || getElement("taskSearch")) return;

    const toolbar = document.createElement("div");
    toolbar.className = "task-toolbar";

    const search = document.createElement("input");
    search.type = "search";
    search.id = "taskSearch";
    search.className = "search-input";
    search.placeholder = "Search your tasks...";

    const filter = document.createElement("select");
    filter.id = "taskFilter";
    filter.className = "filter-select";

    [
        ["All", "All Tasks"],
        ["Pending", "Pending"],
        ["In Progress", "In Progress"],
        ["Completed", "Completed"]
    ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        filter.appendChild(option);
    });

    toolbar.append(search, filter);
    taskList.parentElement.insertBefore(toolbar, taskList);

    search.addEventListener("input", filterTasks);
    filter.addEventListener("change", filterTasks);
}

function filterTasks() {
    const search = getElement("taskSearch");
    const filter = getElement("taskFilter");

    const searchValue = search
        ? search.value.toLowerCase().trim()
        : "";

    const filterValue = filter ? filter.value : "All";

    const filtered = allTasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(searchValue);

        const matchesStatus =
            filterValue === "All" || task.status === filterValue;

        return matchesSearch && matchesStatus;
    });

    displayTasks(filtered);
}

// ==========================================
// LOAD TASKS
// ==========================================

async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error("Unable to load tasks");
        }

        allTasks = await response.json();

        displayTasks(allTasks);
        updateStatistics(allTasks);
        renderCalendar();
        updateAnalytics();
        updateNotifications();

    } catch (error) {
        console.error("Task loading error:", error);

        if (taskList) {
            taskList.textContent =
                "Unable to load tasks. Please refresh the page.";
        }
    }
}

// ==========================================
// DISPLAY TASKS
// ==========================================

function displayTasks(tasks) {
    if (!taskList) return;

    taskList.replaceChildren();

    if (tasks.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "No tasks found. Add your first task!";
        taskList.appendChild(empty);
        return;
    }

    tasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        const details = document.createElement("div");

        const title = document.createElement("div");
        title.className = "task-title";
        title.textContent = task.title;

        const meta = document.createElement("div");
        meta.className = "task-meta";
        meta.textContent =
            `${task.priority} Priority · Due: ${formatDate(task.due_date)}`;

        const statusBadge = document.createElement("span");
        statusBadge.className = "task-status";
        statusBadge.textContent = task.status;

        details.append(title, meta, statusBadge);

        const controls = document.createElement("div");
        controls.className = "task-controls";

        const status = document.createElement("select");

        ["Pending", "In Progress", "Completed"].forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            status.appendChild(option);
        });

        status.value = task.status;

        status.addEventListener("change", () => {
            updateTask(task.id, { status: status.value });
        });

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editTask(task);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        controls.append(status, editButton, deleteButton);
        item.append(details, controls);

        taskList.appendChild(item);
    });
}

// ==========================================
// DASHBOARD STATISTICS
// ==========================================

function updateStatistics(tasks) {
    setText("totalTasks", tasks.length);

    setText(
        "pendingTasks",
        tasks.filter(task => task.status === "Pending").length
    );

    setText(
        "progressTasks",
        tasks.filter(task => task.status === "In Progress").length
    );

    setText(
        "completedTasks",
        tasks.filter(task => task.status === "Completed").length
    );
}

// ==========================================
// ADD TASK FORM
// ==========================================

if (addTaskBtn) {
    addTaskBtn.addEventListener("click", () => {
        if (!taskForm) return;

        editingTaskId = null;

        if (saveTaskBtn) {
            saveTaskBtn.textContent = "Save Task";
        }

        taskForm.classList.toggle("show");
        addTaskBtn.classList.toggle("selected");
    });
}

// ==========================================
// SAVE OR UPDATE TASK
// ==========================================

async function saveTask(title, priority = "Medium", dueDate = "") {
    if (!title.trim()) {
        throw new Error("Task title is required");
    }

    const editing = editingTaskId !== null;

    const url = editing
        ? `/api/tasks/${editingTaskId}`
        : "/api/tasks";

    const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            title: title.trim(),
            priority,
            due_date: dueDate
        })
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Could not save task");
    }

    editingTaskId = null;

    await loadTasks();

    return true;
}

// ==========================================
// EDIT TASK
// ==========================================

function editTask(task) {
    if (!taskForm) return;

    editingTaskId = task.id;

    taskTitle.value = task.title;
    taskPriority.value = task.priority;
    taskDate.value = task.due_date || "";

    taskForm.classList.add("show");

    if (addTaskBtn) {
        addTaskBtn.classList.add("selected");
    }

    if (saveTaskBtn) {
        saveTaskBtn.textContent = "Update Task";
    }

    taskForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// ==========================================
// SAVE BUTTON
// ==========================================

if (saveTaskBtn) {
    saveTaskBtn.addEventListener("click", async event => {
        event.preventDefault();

        const title = taskTitle ? taskTitle.value.trim() : "";

        if (!title) {
            alert("Please enter a task name.");
            if (taskTitle) taskTitle.focus();
            return;
        }

        try {
            await saveTask(
                title,
                taskPriority.value,
                taskDate.value
            );

            taskTitle.value = "";
            taskDate.value = "";
            taskPriority.value = "Medium";

            taskForm.classList.remove("show");

            if (addTaskBtn) {
                addTaskBtn.classList.remove("selected");
            }

            saveTaskBtn.textContent = "Save Task";

        } catch (error) {
            alert(error.message);
            console.error(error);
        }
    });
}

// ==========================================
// UPDATE TASK
// ==========================================

async function updateTask(id, data) {
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error("Task update failed");
        }

        await loadTasks();

    } catch (error) {
        console.error("Update error:", error);
        alert("Unable to update task.");
    }
}

// ==========================================
// DELETE TASK
// ==========================================

async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Delete failed");
        }

        await loadTasks();

    } catch (error) {
        console.error("Delete error:", error);
        alert("Unable to delete task.");
    }
}

// ==========================================
// ANALYTICS
// ==========================================

function setBarWidth(id, percentage) {
    const element = getElement(id);

    if (element) {
        element.style.width =
            `${Math.min(100, Math.max(0, percentage))}%`;
    }
}

async function updateAnalytics() {
    try {
        const response = await fetch("/api/analytics");

        if (!response.ok) {
            throw new Error("Unable to load analytics");
        }

        const data = await response.json();

        const total = Number(data.total) || 0;
        const pending = Number(data.pending) || 0;
        const progress = Number(data.in_progress) || 0;
        const completed = Number(data.completed) || 0;

        const priority = data.priority || {};

        const high = Number(priority.high) || 0;
        const medium = Number(priority.medium) || 0;
        const low = Number(priority.low) || 0;

        const percentage = total
            ? completed / total * 100
            : 0;

        setText("analyticsTotal", total);
        setText("completionRate", `${Math.round(percentage)}%`);
        setText("analyticsCompleted", completed);

        setText("analyticsPendingCount", pending);
        setText("analyticsProgressCount", progress);
        setText("analyticsCompletedCount", completed);

        setBarWidth("pendingBar", total ? pending / total * 100 : 0);
        setBarWidth("progressBar", total ? progress / total * 100 : 0);
        setBarWidth("completedBar", total ? completed / total * 100 : 0);

        setText("highPriorityCount", high);
        setText("mediumPriorityCount", medium);
        setText("lowPriorityCount", low);

        setBarWidth("highPriorityBar", total ? high / total * 100 : 0);
        setBarWidth("mediumPriorityBar", total ? medium / total * 100 : 0);
        setBarWidth("lowPriorityBar", total ? low / total * 100 : 0);

        let message = "Add tasks to start tracking your productivity.";

        if (total > 0 && completed === total) {
            message = "Excellent! All your tasks are completed.";
        } else if (total > 0) {
            message = "Keep going! Every completed task moves you forward.";
        }

        setText("analyticsMessage", message);

    } catch (error) {
        console.error("Analytics error:", error);
        setText("analyticsMessage", "Unable to load analytics.");
    }
}

// ==========================================
// SMART DATE UNDERSTANDING
// ==========================================

async function createSmartTask(command) {
    const response = await fetch("/api/understand-task", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ command })
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Unable to understand task");
    }

    await saveTask(result.title, "Medium", result.due_date);

    let message = `Task added successfully: ${result.title}`;

    if (result.due_date) {
        message += `. Due date: ${formatDate(result.due_date)}`;
    }

    return message;
}

// ==========================================
// SMART ASSISTANT
// ==========================================

const assistantHint = getElement("assistantHint");

async function handleAssistantCommand() {
    if (!assistantInput) return;

    const command = assistantInput.value.trim();

    if (!command) return;

    const text = command.toLowerCase();

    if (assistantHint) {
        assistantHint.textContent = "Processing your request...";
    }

    try {
        let message = "";

        if (
            text.startsWith("add ") ||
            text.startsWith("create ") ||
            text.startsWith("remind me to ") ||
            text.startsWith("remind me ")
        ) {
            message = await createSmartTask(command);
        } else {
            const response = await fetch("/api/tasks");

            if (!response.ok) {
                throw new Error("Unable to retrieve tasks");
            }

            const tasks = await response.json();

            if (text.includes("pending")) {
                const list = tasks.filter(
                    task => task.status === "Pending"
                );

                message = list.length
                    ? `You have ${list.length} pending tasks: ${list.map(task => task.title).join(", ")}`
                    : "You have no pending tasks.";
            }

            else if (text.includes("completed")) {
                const list = tasks.filter(
                    task => task.status === "Completed"
                );

                message = list.length
                    ? `Completed tasks: ${list.map(task => task.title).join(", ")}`
                    : "You have no completed tasks.";
            }

            else if (
                text.includes("in progress") ||
                text.includes("progress")
            ) {
                const list = tasks.filter(
                    task => task.status === "In Progress"
                );

                message = list.length
                    ? `You have ${list.length} tasks in progress.`
                    : "You have no tasks in progress.";
            }

            else if (
                text.includes("all tasks") ||
                text.includes("show tasks") ||
                text.includes("list tasks")
            ) {
                message = tasks.length
                    ? `Your tasks are: ${tasks.map(task => task.title).join(", ")}`
                    : "You have no tasks yet.";
            }

            else if (
                text.includes("how many") ||
                text.includes("total tasks")
            ) {
                message = `You have ${tasks.length} tasks in total.`;
            }

            else if (text.includes("today")) {
                const today = getLocalDateString(new Date());

                const list = tasks.filter(
                    task => task.due_date === today
                );

                message = list.length
                    ? `You have ${list.length} tasks due today.`
                    : "You have no tasks due today.";
            }

            else if (text.includes("overdue")) {
                const today = getLocalDateString(new Date());

                const list = tasks.filter(task =>
                    task.due_date &&
                    task.due_date < today &&
                    task.status !== "Completed"
                );

                message = list.length
                    ? `You have ${list.length} overdue tasks.`
                    : "You have no overdue tasks.";
            }

            else if (
                text.includes("help") ||
                text.includes("what can you do")
            ) {
                message =
                    "I can add tasks, show pending tasks, completed tasks, tasks in progress, all tasks, today's tasks and overdue tasks.";
            }

            else {
                message =
                    "Try asking me: Show pending tasks, Show all tasks, How many tasks, or Add assignment tomorrow.";
            }
        }

        if (assistantHint) {
            assistantHint.textContent = message;
        }

        speakResponse(message);

    } catch (error) {
        console.error("Assistant error:", error);

        if (assistantHint) {
            assistantHint.textContent =
                error.message || "Something went wrong.";
        }
    }

    assistantInput.value = "";
}

if (assistantSend) {
    assistantSend.addEventListener("click", handleAssistantCommand);
}

if (assistantInput) {
    assistantInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            handleAssistantCommand();
        }
    });
}

// ==========================================
// MICROPHONE / VOICE INPUT
// ==========================================

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

if (micBtn) {
    if (SpeechRecognition) {
        const recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = false;
        recognition.interimResults = false;

        micBtn.addEventListener("click", () => {
            try {
                recognition.start();

                if (voiceStatus) {
                    voiceStatus.textContent = "Listening...";
                }
            } catch (error) {
                console.error("Microphone error:", error);
            }
        });

        recognition.onresult = event => {
            const transcript = event.results[0][0].transcript;

            if (assistantInput) {
                assistantInput.value = transcript;
            }

            if (voiceStatus) {
                voiceStatus.textContent = "Voice captured successfully.";
            }

            handleAssistantCommand();
        };

        recognition.onerror = () => {
            if (voiceStatus) {
                voiceStatus.textContent =
                    "Microphone error. Please try again.";
            }
        };

        recognition.onend = () => {
            if (voiceStatus && voiceStatus.textContent === "Listening...") {
                voiceStatus.textContent = "Voice assistant is ready.";
            }
        };

    } else {
        micBtn.disabled = true;

        if (voiceStatus) {
            voiceStatus.textContent =
                "Voice recognition is not supported in this browser.";
        }
    }
}

// ==========================================
// CALENDAR
// ==========================================

const calendarMonth = getElement("calendarMonth");
const calendarDays = getElement("calendarDays");
const calendarTasks = getElement("calendarTasks");
const selectedDateTitle = getElement("selectedDateTitle");

const prevMonthBtn = getElement("prevMonth");
const nextMonthBtn = getElement("nextMonth");

let calendarDate = new Date();
let selectedDate = getLocalDateString(new Date());

function renderCalendar() {
    if (!calendarDays || !calendarMonth) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    calendarMonth.textContent =
        calendarDate.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

    calendarDays.replaceChildren();

    for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement("div");
        emptyDay.className = "calendar-day empty";
        calendarDays.appendChild(emptyDay);
    }

    const today = getLocalDateString(new Date());

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateString = getLocalDateString(date);

        const dayTasks = allTasks.filter(
            task => task.due_date === dateString
        );

        const dayElement = document.createElement("button");
        dayElement.type = "button";
        dayElement.className = "calendar-day";
        dayElement.textContent = day;

        if (dateString === today) {
            dayElement.classList.add("today");
        }

        if (dateString === selectedDate) {
            dayElement.classList.add("selected");
        }

        if (dayTasks.length > 0) {
            dayElement.classList.add("has-task");
            dayElement.title = `${dayTasks.length} task(s) due`;
        }

        dayElement.addEventListener("click", () => {
            selectedDate = dateString;
            renderCalendar();
            showCalendarTasks(dateString);
        });

        calendarDays.appendChild(dayElement);
    }

    showCalendarTasks(selectedDate);
}

function showCalendarTasks(dateString) {
    if (!calendarTasks) return;

    const dateTasks = allTasks.filter(
        task => task.due_date === dateString
    );

    if (selectedDateTitle) {
        selectedDateTitle.textContent =
            `Tasks for ${formatDate(dateString)}`;
    }

    calendarTasks.replaceChildren();

    if (dateTasks.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "No tasks scheduled for this date.";
        calendarTasks.appendChild(empty);
        return;
    }

    dateTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "calendar-task-item";

        const title = document.createElement("strong");
        title.textContent = task.title;

        const details = document.createElement("p");
        details.textContent =
            `${task.priority} Priority · ${task.status}`;

        item.append(title, details);
        calendarTasks.appendChild(item);
    });
}

if (prevMonthBtn) {
    prevMonthBtn.addEventListener("click", () => {
        calendarDate.setMonth(calendarDate.getMonth() - 1);
        renderCalendar();
    });
}

if (nextMonthBtn) {
    nextMonthBtn.addEventListener("click", () => {
        calendarDate.setMonth(calendarDate.getMonth() + 1);
        renderCalendar();
    });
}

// ==========================================
// NOTIFICATIONS
// ==========================================

function updateNotifications() {
    const notificationBtn = getElement("notificationBtn");

    if (!notificationBtn) return;

    const today = getLocalDateString(new Date());

    const alerts = allTasks.filter(task =>
        task.due_date &&
        task.due_date <= today &&
        task.status !== "Completed"
    );

    let panel = getElement("notificationPanel");

    if (!panel) {
        panel = document.createElement("div");
        panel.id = "notificationPanel";
        panel.className = "notification-panel";

        notificationBtn.parentElement.appendChild(panel);
    }

    panel.replaceChildren();

    const heading = document.createElement("strong");
    heading.textContent = "Notifications";
    panel.appendChild(heading);

    if (alerts.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "You're all caught up!";
        panel.appendChild(empty);
    } else {
        alerts.forEach(task => {
            const item = document.createElement("div");
            item.className = "notification-item";

            const title = document.createElement("strong");
            title.textContent = task.title;

            const description = document.createElement("p");
            description.textContent =
                task.due_date < today
                    ? "Overdue task"
                    : "Due today";

            item.append(title, description);
            panel.appendChild(item);
        });
    }

    notificationBtn.title =
        alerts.length
            ? `${alerts.length} task notification(s)`
            : "No new notifications";
}

const notificationBtn = getElement("notificationBtn");

if (notificationBtn) {
    notificationBtn.addEventListener("click", () => {
        const panel = getElement("notificationPanel");

        if (panel) {
            panel.classList.toggle("show");
        }
    });
}

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

const navItems = document.querySelectorAll(".nav-item");

const welcomeSection = document.querySelector(".welcome-section");
const statsGrid = document.querySelector(".stats-grid");
const contentGrid = document.querySelector(".content-grid");
const taskPanel = document.querySelector(".task-panel");
const focusPanel = document.querySelector(".focus-panel");
const footer = document.querySelector("footer");

function showPage(page) {
    if (welcomeSection) welcomeSection.style.display = "none";
    if (statsGrid) statsGrid.style.display = "none";
    if (contentGrid) contentGrid.style.display = "none";
    if (calendarPanel) calendarPanel.style.display = "none";
    if (analyticsPage) analyticsPage.style.display = "none";
    if (settingsPage) settingsPage.style.display = "none";

    if (focusPanel) focusPanel.style.display = "";
    if (taskPanel) taskPanel.style.gridColumn = "";

    navItems.forEach(item => item.classList.remove("active"));

    const selectedNav = document.querySelector(
        `.nav-item[data-page="${page}"]`
    );

    if (selectedNav) {
        selectedNav.classList.add("active");
    }

    if (page === "dashboard") {
        if (welcomeSection) welcomeSection.style.display = "";
        if (statsGrid) statsGrid.style.display = "";
        if (contentGrid) contentGrid.style.display = "";
    }

    else if (page === "tasks") {
        if (contentGrid) contentGrid.style.display = "";
        if (focusPanel) focusPanel.style.display = "none";

        if (taskPanel) {
            taskPanel.style.gridColumn = "1 / -1";
        }
    }

    else if (page === "calendar") {
        if (calendarPanel) calendarPanel.style.display = "block";
        renderCalendar();
    }

    else if (page === "analytics") {
        if (analyticsPage) analyticsPage.style.display = "block";
        updateAnalytics();
    }

    else if (page === "settings") {
        if (settingsPage) {
            settingsPage.style.display = "block";
        } else {
            if (contentGrid) contentGrid.style.display = "";
            if (focusPanel) focusPanel.style.display = "none";

            if (taskPanel) {
                taskPanel.style.gridColumn = "1 / -1";
            }
        }
    }

    if (footer) {
        footer.style.display = "";
    }
}

navItems.forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// ==========================================
// INITIALIZE EVORIX
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    updateClock();
    updateVoiceSettings();
    applyTheme(localStorage.getItem("evorixTheme") || "dark");

    createTaskToolbar();
    loadTasks();

    renderCalendar();
    showPage("dashboard");

    const savedName = localStorage.getItem("evorixProfileName");

    if (savedName) {
        const welcomeTitle = document.querySelector(".welcome-section h1");

        if (welcomeTitle) {
            welcomeTitle.textContent = `Welcome back, ${savedName}!`;
        }
    }
});
