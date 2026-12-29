
import os
from datetime import timedelta


# ==========================================
# BASE DIRECTORY
# ==========================================

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


# ==========================================
# EVORIX APPLICATION CONFIGURATION
# ==========================================

class Config:

    # --------------------------------------
    # APPLICATION SECURITY
    # --------------------------------------

    SECRET_KEY = os.getenv(
        "SECRET_KEY",
        "evorix-development-key-change-before-deployment"
    )

    DEBUG = os.getenv(
        "FLASK_DEBUG",
        "True"
    ).lower() == "true"

    # --------------------------------------
    # DATABASE SETTINGS
    # --------------------------------------

    DATABASE = os.path.join(
        BASE_DIR,
        "evorix.db"
    )

    DATABASE_TIMEOUT = 30

    # --------------------------------------
    # SESSION SETTINGS
    # --------------------------------------

    SESSION_COOKIE_HTTPONLY = True

    SESSION_COOKIE_SAMESITE = "Lax"

    SESSION_COOKIE_SECURE = (
        os.getenv(
            "COOKIE_SECURE",
            "False"
        ).lower() == "true"
    )

    PERMANENT_SESSION_LIFETIME = timedelta(days=7)

    # --------------------------------------
    # REQUEST SETTINGS
    # --------------------------------------

    MAX_CONTENT_LENGTH = 10 * 1024 * 1024

    JSON_SORT_KEYS = False

    # --------------------------------------
    # APPLICATION INFORMATION
    # --------------------------------------

    APP_NAME = "EVORIX"

    APP_VERSION = "1.0.0"

    APP_DESCRIPTION = (
        "AI-Powered Smart Task Management System"
    )

    TIMEZONE = "Asia/Kolkata"

    # --------------------------------------
    # TASK SETTINGS
    # --------------------------------------

    DEFAULT_PRIORITY = "Medium"

    DEFAULT_STATUS = "Pending"

    VALID_PRIORITIES = [
        "High",
        "Medium",
        "Low"
    ]

    VALID_STATUSES = [
        "Pending",
        "In Progress",
        "Completed"
    ]

    # --------------------------------------
    # DATE SETTINGS
    # --------------------------------------

    DATE_FORMAT = "%Y-%m-%d"

    DISPLAY_DATE_FORMAT = "%d %B %Y"

    # --------------------------------------
    # PAGINATION SETTINGS
    # --------------------------------------

    DEFAULT_PAGE_SIZE = 20

    MAX_PAGE_SIZE = 100
