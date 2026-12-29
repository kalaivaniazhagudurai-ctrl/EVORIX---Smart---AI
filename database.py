
import sqlite3
from contextlib import contextmanager
from config import Config


# ==========================================
# DATABASE CONFIGURATION
# ==========================================

DATABASE = Config.DATABASE
DATABASE_TIMEOUT = 30


# ==========================================
# DATABASE CONNECTION
# ==========================================

def get_connection():

    connection = sqlite3.connect(
        DATABASE,
        timeout=DATABASE_TIMEOUT
    )

    connection.row_factory = sqlite3.Row

    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 30000")
    connection.execute("PRAGMA synchronous = NORMAL")

    return connection


# ==========================================
# SAFE DATABASE SESSION
# ==========================================

@contextmanager
def database_session():

    connection = get_connection()

    try:
        yield connection
        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# ==========================================
# CREATE DATABASE TABLES
# ==========================================

def create_tables():

    with database_session() as connection:

        # TASKS TABLE
        connection.execute("""
            CREATE TABLE IF NOT EXISTS tasks (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                title TEXT NOT NULL,

                priority TEXT NOT NULL DEFAULT 'Medium'
                    CHECK(priority IN ('High', 'Medium', 'Low')),

                status TEXT NOT NULL DEFAULT 'Pending'
                    CHECK(status IN (
                        'Pending',
                        'In Progress',
                        'Completed'
                    )),

                due_date TEXT DEFAULT '',

                created_at TIMESTAMP
                    DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # PERFORMANCE INDEXES

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_tasks_status
            ON tasks(status)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_tasks_priority
            ON tasks(priority)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_tasks_due_date
            ON tasks(due_date)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_tasks_created_at
            ON tasks(created_at)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_tasks_status_priority
            ON tasks(status, priority)
        """)


# ==========================================
# DATABASE HEALTH CHECK
# ==========================================

def check_database():

    try:

        with database_session() as connection:

            result = connection.execute(
                "SELECT 1"
            ).fetchone()

            return result is not None

    except sqlite3.Error as error:

        print("Database health check failed:", error)
        return False


# ==========================================
# DATABASE INITIALIZATION
# ==========================================

def initialize_database():

    try:

        create_tables()

        connection = get_connection()

        try:
            connection.execute(
                "PRAGMA journal_mode = WAL"
            )

        finally:
            connection.close()

        if check_database():

            print("================================")
            print("EVORIX DATABASE CONNECTED")
            print("Database:", DATABASE)
            print("Status: SUCCESS")
            print("================================")

            return True

        print("EVORIX database connection failed!")
        return False

    except sqlite3.Error as error:

        print("Database initialization error:", error)
        return False


# ==========================================
# RUN DATABASE DIRECTLY
# ==========================================

if __name__ == "__main__":

    initialize_database()
