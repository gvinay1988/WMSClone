import mysql.connector
from flask import Blueprint, current_app

from database import get_connection
from userConfiguration import get_current_user, respond


header_menu_bp = Blueprint("header_menu", __name__)

DEFAULT_MENU_ITEMS = (
    ("client", "Client", None, "pi pi-user icon-client", None, 1, "main", None),
    ("client-list", "Client List", "/client/list", None, "client", 1, "main", None),
    ("client-create", "Create Client", "/client/create", None, "client", 2, "main", None),
    ("client-settings", "Client Settings", "/client/settings", None, "client", 3, "main", None),
    ("inbound", "Inbound", None, "pi pi-sign-in icon-inbound", None, 2, "main", None),
    ("inbound-orders", "Inbound Orders", "/inbound/orders", None, "inbound", 1, "main", None),
    ("inbound-receiving", "Receiving", "/inbound/receiving", None, "inbound", 2, "main", None),
    ("inbound-putaway", "Put Away", "/inbound/putaway", None, "inbound", 3, "main", None),
    ("outbound", "Outbound", None, "pi pi-sign-out icon-outbound", None, 3, "main", None),
    ("outbound-orders", "Outbound Orders", "/outbound/orders", None, "outbound", 1, "main", None),
    ("outbound-picking", "Picking", "/outbound/picking", None, "outbound", 2, "main", None),
    ("outbound-packing", "Packing", "/outbound/packing", None, "outbound", 3, "main", None),
    ("outbound-shipping", "Shipping", "/outbound/shipping", None, "outbound", 4, "main", None),
    ("more", "More", None, "pi pi-ellipsis-v icon-more", None, 1, "more", None),
    ("masters", "Masters", None, "pi pi-th-large icon-masters", "more", 1, "more", None),
    ("supplier", "Supplier Master", "/master/supplier", "pi pi-truck icon-supplier", "masters", 1, "more", None),
    ("customer", "Customer Master", "/master/customer", "pi pi-users", "masters", 2, "more", None),
    ("state", "State Master", "/master/statemaster", "pi pi-map icon-state", "masters", 3, "more", None),
    ("product", "Product Master", "/master/productMaster", "pi pi-box icon-product", "masters", 4, "more", None),
    ("warehouse", "Warehouse Master", "/master/warehouse", "pi pi-warehouse", "masters", 5, "more", None),
    ("organization", "Organization Master", "/master/organization", "pi pi-sitemap", "masters", 6, "more", None),
    ("vehicle", "Vehicle Master", "/master/vehicle", "pi pi-car", "masters", 7, "more", None),
    ("transporter", "Transporter Master", "/master/transporter", "pi pi-send", "masters", 8, "more", None),
    ("product-by-supplier", "Product by Supplier", "/master/productBySupplier", "pi pi-link icon-supplier", "masters", 9, "more", None),
    ("product-category-group", "Product Category Group", "/master/productCategoryGroup", "pi pi-sitemap icon-category", "masters", 10, "more", None),
    ("vehicle-by-transporter", "Vehicle By Transporter", "/master/vehicleByTransporter", "pi pi-sitemap icon-category", "masters", 11, "more", None),
    ("state-tax", "State Tax", "/master/stateTax", "pi pi-percentage icon-state", "masters", 12, "more", None),
    ("settings", "Settings", "/settings", "pi pi-cog icon-settings", "more", 2, "more", None),
    ("configurations", "Configurations", None, "pi pi-sliders-h icon-configuration", "more", 3, "more", None),
    ("parameter", "Parameter", "/configuration/parameter", "pi pi-tags icon-parameter", "configurations", 1, "more", None),
    ("user-configuration", "User Configurations", "/configuration/userConfiguration", "pi pi-users icon-users", "configurations", 2, "more", None),
    ("process-permission", "Process Permission", "/configuration/processPermission", "pi pi-lock", "configurations", 3, "more", None),
    ("help", "Help", "/help", "pi pi-question-circle icon-help", "more", 4, "more", None),
    ("logout", "Logout", None, "pi pi-power-off icon-logout", "more", 5, "more", "logout"),
)


def initialize_header_menu() -> None:
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS header_menu (
                id INT AUTO_INCREMENT PRIMARY KEY,
                menu_name VARCHAR(120) NOT NULL,
                route VARCHAR(255) NULL,
                icon_class VARCHAR(160) NULL,
                parent_id INT NULL,
                menu_order INT NOT NULL DEFAULT 0,
                placement VARCHAR(20) NOT NULL DEFAULT 'main',
                menu_action VARCHAR(40) NULL,
                is_active BOOLEAN NOT NULL DEFAULT TRUE,
                FOREIGN KEY (parent_id) REFERENCES header_menu(id)
                    ON DELETE CASCADE
            )
            """
        )
        cursor.execute("SHOW COLUMNS FROM header_menu")
        columns = {row[0] for row in cursor.fetchall()}
        if "menu_action" not in columns:
            if "action" in columns:
                cursor.execute(
                    "ALTER TABLE header_menu CHANGE COLUMN `action` menu_action VARCHAR(40) NULL"
                )
            else:
                cursor.execute(
                    "ALTER TABLE header_menu ADD COLUMN menu_action VARCHAR(40) NULL"
                )
        cursor.execute("SELECT COUNT(*) FROM header_menu")
        if cursor.fetchone()[0] == 0:
            ids_by_key = {}
            for key, name, route, icon, parent_key, order, placement, action in DEFAULT_MENU_ITEMS:
                cursor.execute(
                    """
                    INSERT INTO header_menu
                        (menu_name, route, icon_class, parent_id, menu_order, placement, menu_action)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        name,
                        route,
                        icon,
                        ids_by_key.get(parent_key),
                        order,
                        placement,
                        action,
                    ),
                )
                ids_by_key[key] = cursor.lastrowid
        conn.commit()
    finally:
        cursor.close()
        conn.close()


@header_menu_bp.post("/headerMenu/services/fetchHeaderMenu")
def fetch_header_menu():
    try:
        if not get_current_user():
            return respond(401, "Missing or invalid bearer token")
    except ValueError as exc:
        return respond(401, str(exc))

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                id,
                menu_name AS menuName,
                route,
                icon_class AS iconClass,
                parent_id AS parentId,
                menu_order AS menuOrder,
                placement,
                menu_action AS action
            FROM header_menu
            WHERE is_active = TRUE
            ORDER BY menu_order, id
            """
        )
        return respond(200, "Header menu fetched successfully", menuList=cursor.fetchall())
    except mysql.connector.Error:
        current_app.logger.exception("Unable to fetch header menu")
        return respond(500, "Unable to fetch header menu")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()
