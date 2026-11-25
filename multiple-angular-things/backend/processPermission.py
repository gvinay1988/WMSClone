from typing import Any

import mysql.connector
from flask import Blueprint, current_app, jsonify, request

from database import get_connection
from parameter import ROLE_OPTIONS
from userConfiguration import get_current_user, respond


process_permission_bp = Blueprint("process_permission", __name__)

MASTER_SCREENS = (
    {"moduleKey": "supplier", "moduleName": "Supplier Master"},
    {"moduleKey": "customer", "moduleName": "Customer Master"},
    {"moduleKey": "state", "moduleName": "State Master"},
    {"moduleKey": "stateTax", "moduleName": "State Tax"},
    {"moduleKey": "product", "moduleName": "Product Master"},
    {"moduleKey": "warehouse", "moduleName": "Warehouse Master"},
    {"moduleKey": "organization", "moduleName": "Organization Master"},
    {"moduleKey": "vehicle", "moduleName": "Vehicle Master"},
    {"moduleKey": "transporter", "moduleName": "Transporter Master"},
    {"moduleKey": "productBySupplier", "moduleName": "Product by Supplier"},
    {"moduleKey": "productCategoryGroup", "moduleName": "Product Category Group"},
    {"moduleKey": "vehicleByTransporter", "moduleName": "Vehicle by Transporter"},
)


def _require_authenticated():
    try:
        if not get_current_user():
            return respond(401, "Missing or invalid bearer token")
    except ValueError as exc:
        return respond(401, str(exc))
    return None


def _available_roles() -> list[str]:
    return list(ROLE_OPTIONS)


def initialize_process_permissions() -> None:
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS process_permissions (
                roleName VARCHAR(100) NOT NULL,
                moduleKey VARCHAR(100) NOT NULL,
                canView BOOLEAN NOT NULL DEFAULT FALSE,
                canCreate BOOLEAN NOT NULL DEFAULT FALSE,
                canUpdate BOOLEAN NOT NULL DEFAULT FALSE,
                canDelete BOOLEAN NOT NULL DEFAULT FALSE,
                PRIMARY KEY (roleName, moduleKey)
            )
            """
        )
    finally:
        cursor.close()
        conn.close()


@process_permission_bp.route(
    "/processPermission/services/fetchRolePermissions",
    methods=["POST", "OPTIONS"],
)
def fetch_role_permissions():
    if request.method == "OPTIONS":
        return "", 200
    auth_error = _require_authenticated()
    if auth_error:
        return auth_error

    payload = request.get_json(silent=True)
    role_name = payload.get("roleName") if isinstance(payload, dict) else None
    if not isinstance(role_name, str) or not role_name.strip():
        return _respond(400, "roleName is required")
    role_name = role_name.strip()

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        if role_name not in _available_roles():
            return _respond(404, "Role not found")
        cursor.execute(
            """
            SELECT moduleKey, canView, canCreate, canUpdate, canDelete
            FROM process_permissions
            WHERE roleName = %s
            """,
            (role_name,),
        )
        stored = {row["moduleKey"]: row for row in cursor.fetchall()}
        permissions = [
            {
                **screen,
                "view": bool(stored.get(screen["moduleKey"], {}).get("canView", 0)),
                "create": bool(stored.get(screen["moduleKey"], {}).get("canCreate", 0)),
                "update": bool(stored.get(screen["moduleKey"], {}).get("canUpdate", 0)),
                "delete": bool(stored.get(screen["moduleKey"], {}).get("canDelete", 0)),
            }
            for screen in MASTER_SCREENS
        ]
        return _respond(200, "Role permissions fetched successfully", permissions=permissions)
    except mysql.connector.Error:
        current_app.logger.exception("Unable to fetch role permissions")
        return _respond(500, "Unable to fetch role permissions")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


@process_permission_bp.route(
    "/processPermission/services/saveRolePermissions",
    methods=["POST", "OPTIONS"],
)
def save_role_permissions():
    if request.method == "OPTIONS":
        return "", 200
    auth_error = _require_authenticated()
    if auth_error:
        return auth_error

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return _respond(400, "Request body is required")
    role_name = payload.get("roleName")
    permission_rows = payload.get("permissions")
    if not isinstance(role_name, str) or not role_name.strip():
        return _respond(400, "roleName is required")
    role_name = role_name.strip()
    if not isinstance(permission_rows, list):
        return _respond(400, "permissions must be a list")

    expected_modules = {screen["moduleKey"] for screen in MASTER_SCREENS}
    received_modules = set()
    normalized_rows = []
    for row in permission_rows:
        if not isinstance(row, dict):
            return _respond(400, "Each permission must be an object")
        module_key = row.get("moduleKey")
        if (
            not isinstance(module_key, str)
            or module_key not in expected_modules
            or module_key in received_modules
        ):
            return _respond(400, "Permission screen names must be unique and valid")
        if any(
            not isinstance(row.get(action), bool)
            for action in ("view", "create", "update", "delete")
        ):
            return _respond(400, "Each permission must be a boolean")
        if any(row[action] for action in ("create", "update", "delete")) and not row["view"]:
            return _respond(400, "View permission is required for other actions")
        received_modules.add(module_key)
        normalized_rows.append(
            (
                role_name,
                module_key,
                row["view"],
                row["create"],
                row["update"],
                row["delete"],
            )
        )
    if received_modules != expected_modules:
        return _respond(400, "Permissions must include every master screen")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        if role_name not in _available_roles():
            return _respond(404, "Role not found")

        conn.start_transaction()
        cursor.execute(
            "DELETE FROM process_permissions WHERE roleName = %s",
            (role_name,),
        )
        cursor.executemany(
            """
            INSERT INTO process_permissions
                (roleName, moduleKey, canView, canCreate, canUpdate, canDelete)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            normalized_rows,
        )
        conn.commit()
        return _respond(200, "Role permissions saved successfully")
    except mysql.connector.Error:
        if conn:
            conn.rollback()
        current_app.logger.exception("Unable to save role permissions")
        return _respond(500, "Unable to save role permissions")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def _respond(status_code: int, message: str, **extra: Any):
    return jsonify(
        {
            "statusCode": status_code,
            "statusMsg": message,
            "success": status_code < 400,
            **extra,
        }
    ), status_code
