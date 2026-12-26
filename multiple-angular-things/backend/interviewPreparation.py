from datetime import date

import mysql.connector
from flask import Blueprint, current_app, request

from database import get_connection
from userConfiguration import get_current_user, respond


interview_preparation_bp = Blueprint("interview_preparation", __name__)

TECHNOLOGIES = ("Angular", "Java", "Python")
WEEKDAYS = ("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")


def initialize_interview_preparation():
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS interview_preparation_topics (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                technology VARCHAR(20) NOT NULL,
                topic_name VARCHAR(120) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_user_topic (user_id, technology, topic_name)
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS interview_study_logs (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                technology VARCHAR(20) NOT NULL,
                topic VARCHAR(120) NOT NULL,
                day VARCHAR(10) NOT NULL,
                study_date DATE NOT NULL,
                notes TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP,
                INDEX study_logs_user_technology (user_id, technology)
            )
            """
        )
    finally:
        cursor.close()
        conn.close()


def _current_user():
    try:
        user_id = get_current_user()
    except ValueError as exc:
        return None, respond(401, str(exc))
    if not user_id:
        return None, respond(401, "Invalid token")
    return user_id, None


def _close(cursor, conn):
    if cursor:
        cursor.close()
    if conn:
        conn.close()


@interview_preparation_bp.route(
    "/interviewPreparation/services/fetchData",
    methods=["POST", "OPTIONS"],
)
def fetch_interview_preparation():
    if request.method == "OPTIONS":
        return "", 200
    user_id, auth_error = _current_user()
    if auth_error:
        return auth_error

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT technology, topic_name
            FROM interview_preparation_topics
            WHERE user_id = %s
            ORDER BY topic_name
            """,
            (user_id,),
        )
        topics = {technology: [] for technology in TECHNOLOGIES}
        for row in cursor.fetchall():
            topics[row["technology"]].append(row["topic_name"])

        cursor.execute(
            """
            SELECT id, technology, topic, day, study_date, notes
            FROM interview_study_logs
            WHERE user_id = %s
            ORDER BY study_date DESC, id DESC
            """,
            (user_id,),
        )
        entries = [
            {
                **row,
                "date": row["study_date"].isoformat(),
            }
            for row in cursor.fetchall()
        ]
        for entry in entries:
            del entry["study_date"]

        return respond(200, "Interview preparation data fetched successfully",
                       topicsByTechnology=topics, entries=entries)
    except mysql.connector.Error:
        current_app.logger.exception("Unable to fetch interview preparation data")
        return respond(500, "Unable to fetch interview preparation data")
    finally:
        _close(cursor, conn)


@interview_preparation_bp.route(
    "/interviewPreparation/services/saveTopic",
    methods=["POST", "OPTIONS"],
)
def save_interview_topic():
    if request.method == "OPTIONS":
        return "", 200
    user_id, auth_error = _current_user()
    if auth_error:
        return auth_error

    payload = request.get_json(silent=True)
    technology = payload.get("technology") if isinstance(payload, dict) else None
    topic = payload.get("topicName") if isinstance(payload, dict) else None
    if technology not in TECHNOLOGIES:
        return respond(400, "A valid technology is required")
    if not isinstance(topic, str) or not topic.strip():
        return respond(400, "Topic name is required")
    topic = topic.strip()
    if len(topic) > 120:
        return respond(400, "Topic name must be 120 characters or fewer")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id FROM interview_preparation_topics
            WHERE user_id = %s AND technology = %s AND topic_name = %s
            """,
            (user_id, technology, topic),
        )
        if cursor.fetchone():
            return respond(409, "This topic already exists for the selected technology")

        cursor.execute(
            """
            INSERT INTO interview_preparation_topics (user_id, technology, topic_name)
            VALUES (%s, %s, %s)
            """,
            (user_id, technology, topic),
        )
        conn.commit()
        return respond(201, "Interview topic saved successfully")
    except mysql.connector.IntegrityError:
        return respond(409, "This topic already exists for the selected technology")
    except mysql.connector.Error:
        if conn:
            conn.rollback()
        current_app.logger.exception("Unable to save interview topic")
        return respond(500, "Unable to save interview topic")
    finally:
        _close(cursor, conn)


@interview_preparation_bp.route(
    "/interviewPreparation/services/saveStudyEntry",
    methods=["POST", "OPTIONS"],
)
def save_study_entry():
    if request.method == "OPTIONS":
        return "", 200
    user_id, auth_error = _current_user()
    if auth_error:
        return auth_error

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return respond(400, "Request body is required")

    technology = payload.get("technology")
    topic = payload.get("topic")
    day = payload.get("day")
    study_date = payload.get("date")
    notes = payload.get("notes")
    entry_id = payload.get("id")

    if technology not in TECHNOLOGIES:
        return respond(400, "A valid technology is required")
    if not isinstance(topic, str) or not topic.strip() or len(topic.strip()) > 120:
        return respond(400, "A valid topic is required")
    if day not in WEEKDAYS:
        return respond(400, "A valid day is required")
    if not isinstance(study_date, str):
        return respond(400, "A valid study date is required")
    try:
        study_date = date.fromisoformat(study_date)
    except ValueError:
        return respond(400, "Study date must use YYYY-MM-DD format")
    if not isinstance(notes, str) or not notes.strip() or len(notes) > 2000:
        return respond(400, "Study notes are required and must be 2000 characters or fewer")
    if entry_id is not None and (
        isinstance(entry_id, bool) or not isinstance(entry_id, int) or entry_id <= 0
    ):
        return respond(400, "Study log ID must be a positive integer")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id FROM interview_preparation_topics
            WHERE user_id = %s AND technology = %s AND topic_name = %s
            """,
            (user_id, technology, topic.strip()),
        )
        if cursor.fetchone() is None:
            return respond(400, "The selected topic does not exist for this technology")

        values = (technology, topic.strip(), day, study_date, notes.strip())
        if entry_id is None:
            cursor.execute(
                """
                INSERT INTO interview_study_logs
                    (user_id, technology, topic, day, study_date, notes)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (user_id, *values),
            )
            entry_id = cursor.lastrowid
            status_code = 201
            status_msg = "Study log saved successfully"
        else:
            cursor.execute(
                "SELECT id FROM interview_study_logs WHERE id = %s AND user_id = %s",
                (entry_id, user_id),
            )
            if cursor.fetchone() is None:
                return respond(404, "Study log not found")
            cursor.execute(
                """
                UPDATE interview_study_logs
                SET technology = %s, topic = %s, day = %s, study_date = %s, notes = %s
                WHERE id = %s AND user_id = %s
                """,
                (*values, entry_id, user_id),
            )
            status_code = 200
            status_msg = "Study log updated successfully"

        conn.commit()
        return respond(
            status_code,
            status_msg,
            entry={
                "id": entry_id,
                "technology": technology,
                "topic": topic.strip(),
                "day": day,
                "date": study_date.isoformat(),
                "notes": notes.strip(),
            },
        )
    except mysql.connector.Error:
        if conn:
            conn.rollback()
        current_app.logger.exception("Unable to save study log")
        return respond(500, "Unable to save study log")
    finally:
        _close(cursor, conn)


@interview_preparation_bp.route(
    "/interviewPreparation/services/deleteStudyEntry",
    methods=["POST", "OPTIONS"],
)
def delete_study_entry():
    if request.method == "OPTIONS":
        return "", 200
    user_id, auth_error = _current_user()
    if auth_error:
        return auth_error

    payload = request.get_json(silent=True)
    entry_id = payload.get("id") if isinstance(payload, dict) else None
    if isinstance(entry_id, bool) or not isinstance(entry_id, int) or entry_id <= 0:
        return respond(400, "A valid study log ID is required")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM interview_study_logs WHERE id = %s AND user_id = %s",
            (entry_id, user_id),
        )
        if cursor.rowcount == 0:
            return respond(404, "Study log not found")
        conn.commit()
        return respond(200, "Study log deleted successfully")
    except mysql.connector.Error:
        if conn:
            conn.rollback()
        current_app.logger.exception("Unable to delete study log")
        return respond(500, "Unable to delete study log")
    finally:
        _close(cursor, conn)
