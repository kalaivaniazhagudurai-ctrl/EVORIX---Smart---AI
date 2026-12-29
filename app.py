
from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
from database import get_connection, create_tables
from config import Config
from datetime import date, timedelta
import re
import sqlite3

# ==========================================
# APP CONFIGURATION
# ==========================================

app = Flask(__name__)
app.config.from_object(Config)

CORS(app)

create_tables()

VALID_STATUSES = ["Pending", "In Progress", "Completed"]
VALID_PRIORITIES = ["High", "Medium", "Low"]


# ==========================================
# DATABASE HELPER
# ==========================================

def get_task_by_id(task_id):
    connection = get_connection()

    try:
        task = connection.execute(
            "SELECT * FROM tasks WHERE id = ?",
            (task_id,)
        ).fetchone()

        return dict(task) if task else None

    finally:
        connection.close()


def valid_date(value):
    if not value:
        return True

    try:
        date.fromisoformat(value)
        return True
    except (ValueError, TypeError):
        return False


def api_error(message, status_code=400):
    return jsonify({"error": message}), status_code


# ==========================================
# HOME PAGE
# ==========================================

@app.route("/")
def home():
    return render_template("index.html")


# ==========================================
# SMART DATE UNDERSTANDING
# ==========================================

def understand_task_date(command):

    today = date.today()
    text = command.lower().strip()
    due_date = ""

    date_patterns = [
        ("day after tomorrow", 2),
        ("tomorrow", 1),
        ("today", 0)
    ]

    for phrase, days in date_patterns:

        if re.search(r"\b" + re.escape(phrase) + r"\b", text):

            due_date = (
                today + timedelta(days=days)
            ).isoformat()

            text = re.sub(
                r"\b" + re.escape(phrase) + r"\b",
                "",
                text
            )

            break

    # Weekday understanding
    if not due_date:

        weekdays = {
            "monday": 0,
            "tuesday": 1,
            "wednesday": 2,
            "thursday": 3,
            "friday": 4,
            "saturday": 5,
            "sunday": 6
        }

        for name, weekday in weekdays.items():

            if re.search(r"\b" + name + r"\b", text):

                difference = (
                    weekday - today.weekday()
                ) % 7

                if difference == 0:
                    difference = 7

                due_date = (
                    today + timedelta(days=difference)
                ).isoformat()

                text = re.sub(
                    r"\b(next\s+)?" + name + r"\b",
                    "",
                    text
                )

                break

    # Remove command words
    remove_words = [
        "add", "create", "task", "remind",
        "reminder", "me", "to", "please",
        "schedule", "a", "new"
    ]

    for word in remove_words:
        text = re.sub(
            r"\b" + re.escape(word) + r"\b",
            "",
            text
        )

    title = " ".join(text.split()).strip()

    return title, due_date


# ==========================================
# GET TASKS + SEARCH + FILTER
# ==========================================

@app.route("/api/tasks", methods=["GET"])
def get_tasks():

    search = request.args.get("search", "").strip()
    status = request.args.get("status", "").strip()
    priority = request.args.get("priority", "").strip()
    due_date = request.args.get("due_date", "").strip()

    query = "SELECT * FROM tasks WHERE 1=1"
    parameters = []

    if search:
        query += " AND title LIKE ?"
        parameters.append("%" + search + "%")

    if status in VALID_STATUSES:
        query += " AND status = ?"
        parameters.append(status)

    if priority in VALID_PRIORITIES:
        query += " AND priority = ?"
        parameters.append(priority)

    if due_date:
        if not valid_date(due_date):
            return api_error("Invalid due date")

        query += " AND due_date = ?"
        parameters.append(due_date)

    query += """
        ORDER BY
        CASE status
            WHEN 'Pending' THEN 1
            WHEN 'In Progress' THEN 2
            WHEN 'Completed' THEN 3
            ELSE 4
        END,
        id DESC
    """

    connection = get_connection()

    try:
        rows = connection.execute(
            query,
            parameters
        ).fetchall()

        return jsonify([dict(row) for row in rows])

    finally:
        connection.close()


# ==========================================
# ADD NEW TASK
# ==========================================

@app.route("/api/tasks", methods=["POST"])
def add_task():

    data = request.get_json(silent=True) or {}

    title = str(data.get("title", "")).strip()
    priority = data.get("priority", "Medium")
    due_date = str(data.get("due_date", "") or "").strip()

    if not title:
        return api_error("Task title is required")

    if len(title) > 250:
        return api_error("Task title must be under 250 characters")

    if priority not in VALID_PRIORITIES:
        priority = "Medium"

    if not valid_date(due_date):
        return api_error("Invalid due date")

    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO tasks
            (title, priority, status, due_date)
            VALUES (?, ?, ?, ?)
            """,
            (title, priority, "Pending", due_date)
        )

        connection.commit()
        task_id = cursor.lastrowid

    finally:
        connection.close()

    return jsonify(get_task_by_id(task_id)), 201


# ==========================================
# SMART ASSISTANT API
# ==========================================

@app.route("/api/understand-task", methods=["POST"])
def understand_task():

    data = request.get_json(silent=True) or {}
    command = str(data.get("command", "")).strip()

    if not command:
        return api_error("Please enter a command")

    title, due_date = understand_task_date(command)

    if not title:
        return api_error("Please provide a task name")

    return jsonify({
        "title": title,
        "due_date": due_date
    })


# ==========================================
# EDIT / UPDATE TASK
# ==========================================

@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):

    data = request.get_json(silent=True) or {}

    existing_task = get_task_by_id(task_id)

    if existing_task is None:
        return api_error("Task not found", 404)

    title = str(
        data.get("title", existing_task["title"])
    ).strip()

    priority = data.get(
        "priority",
        existing_task["priority"]
    )

    status = data.get(
        "status",
        existing_task["status"]
    )

    due_date = str(
        data.get(
            "due_date",
            existing_task["due_date"] or ""
        ) or ""
    ).strip()

    if not title:
        return api_error("Task title is required")

    if len(title) > 250:
        return api_error("Task title must be under 250 characters")

    if priority not in VALID_PRIORITIES:
        return api_error("Invalid priority")

    if status not in VALID_STATUSES:
        return api_error("Invalid task status")

    if not valid_date(due_date):
        return api_error("Invalid due date")

    connection = get_connection()

    try:
        connection.execute(
            """
            UPDATE tasks
            SET title = ?,
                priority = ?,
                status = ?,
                due_date = ?
            WHERE id = ?
            """,
            (title, priority, status, due_date, task_id)
        )

        connection.commit()

    finally:
        connection.close()

    return jsonify(get_task_by_id(task_id))


# ==========================================
# DELETE TASK
# ==========================================

@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):

    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM tasks WHERE id = ?",
            (task_id,)
        )

        connection.commit()

        if cursor.rowcount == 0:
            return api_error("Task not found", 404)

    finally:
        connection.close()

    return jsonify({
        "message": "Task deleted successfully"
    })


# ==========================================
# ANALYTICS API
# ==========================================

@app.route("/api/analytics", methods=["GET"])
def get_analytics():

    connection = get_connection()

    try:
        rows = connection.execute(
            "SELECT * FROM tasks"
        ).fetchall()

        tasks = [dict(row) for row in rows]

    finally:
        connection.close()

    today = date.today().isoformat()

    total = len(tasks)

    pending = sum(
        task["status"] == "Pending" for task in tasks
    )

    in_progress = sum(
        task["status"] == "In Progress" for task in tasks
    )

    completed = sum(
        task["status"] == "Completed" for task in tasks
    )

    high = sum(
        task["priority"] == "High" for task in tasks
    )

    medium = sum(
        task["priority"] == "Medium" for task in tasks
    )

    low = sum(
        task["priority"] == "Low" for task in tasks
    )

    overdue = sum(
        1 for task in tasks
        if task["due_date"]
        and task["due_date"] < today
        and task["status"] != "Completed"
    )

    upcoming = sum(
        1 for task in tasks
        if task["due_date"]
        and task["due_date"] >= today
        and task["status"] != "Completed"
    )

    completion_percentage = (
        round((completed / total) * 100)
        if total else 0
    )

    return jsonify({
        "total": total,
        "pending": pending,
        "in_progress": in_progress,
        "completed": completed,
        "completion_percentage": completion_percentage,
        "overdue": overdue,
        "upcoming": upcoming,
        "priority": {
            "high": high,
            "medium": medium,
            "low": low
        }
    })


# ==========================================
# CALENDAR API
# ==========================================

@app.route("/api/calendar", methods=["GET"])
def get_calendar_tasks():

    month = request.args.get("month", "").strip()

    if not re.fullmatch(r"\d{4}-\d{2}", month):
        return api_error("Month must use YYYY-MM format")

    try:
        date.fromisoformat(month + "-01")
    except ValueError:
        return api_error("Invalid month")

    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT * FROM tasks
            WHERE due_date LIKE ?
            ORDER BY due_date ASC, id DESC
            """,
            (month + "%",)
        ).fetchall()

        return jsonify([dict(row) for row in rows])

    finally:
        connection.close()


# ==========================================
# NOTIFICATIONS API
# ==========================================

@app.route("/api/notifications", methods=["GET"])
def get_notifications():

    today = date.today()
    today_text = today.isoformat()
    tomorrow = (today + timedelta(days=1)).isoformat()

    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT * FROM tasks
            WHERE status != 'Completed'
            AND due_date IS NOT NULL
            AND due_date != ''
            AND due_date <= ?
            ORDER BY due_date ASC
            """,
            (tomorrow,)
        ).fetchall()

        tasks = [dict(row) for row in rows]

    finally:
        connection.close()

    notifications = []

    for task in tasks:

        task_due = task["due_date"]

        if task_due < today_text:
            notification_type = "overdue"
            message = "Overdue task: " + task["title"]

        elif task_due == today_text:
            notification_type = "today"
            message = "Due today: " + task["title"]

        else:
            notification_type = "upcoming"
            message = "Due tomorrow: " + task["title"]

        notifications.append({
            "task_id": task["id"],
            "title": task["title"],
            "due_date": task_due,
            "status": task["status"],
            "type": notification_type,
            "message": message
        })

    return jsonify({
        "count": len(notifications),
        "notifications": notifications
    })


# ==========================================
# HEALTH CHECK
# ==========================================

@app.route("/api/health", methods=["GET"])
def health_check():

    return jsonify({
        "status": "success",
        "application": "EVORIX",
        "version": app.config.get("APP_VERSION", "1.0.0"),
        "message": "EVORIX backend is running"
    })


# ==========================================
# API ERROR HANDLING
# ==========================================

@app.errorhandler(404)
def page_not_found(error):

    if request.path.startswith("/api/"):
        return api_error("API endpoint not found", 404)

    return "Page not found", 404


@app.errorhandler(500)
def internal_server_error(error):

    app.logger.exception("Internal server error")

    if request.path.startswith("/api/"):
        return api_error("Internal server error", 500)

    return "Something went wrong. Please try again.", 500


# ==========================================
# RUN APPLICATION
# ==========================================

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=app.config.get("DEBUG", True)
    )
