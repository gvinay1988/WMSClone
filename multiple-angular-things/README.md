# MultipleAngularThings

This project contains an Angular frontend and a Python Flask API backed by MySQL.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the application architecture and request flow.

## Start the backend

1. Open a terminal in the project root.
2. Create and activate a Python virtual environment if needed.
3. Install the backend dependencies:

```bash
pip install -r backend/requirements.txt
```

4. Start the API:

```bash
python backend/app.py
```

The backend runs at `http://127.0.0.1:8000`. Its status endpoint is `http://127.0.0.1:8000/`.

## Product master API

The product master endpoints require the bearer token returned by `/auth/login`:

- `POST /productMaster/services/saveorUpdateProductMaster` creates a product or updates the product matching its `id`.
- `POST /productMaster/services/fetchAllProducts` returns the product list.
- `POST /productMaster/services/deleteProductMaster` deletes the product matching the submitted `id`.

The product table is created automatically when the backend starts.

## Start the Angular app

1. Install frontend dependencies:

```bash
npm install
```

2. Start the Angular development server:

```bash
npm start
```

3. Open `http://localhost:4200` in your browser.

## Login credentials

Use the local demo credentials configured by the backend:

- Email: `admin@example.com`
- Password: `password123`

## Build the Angular app

```bash
npm run build
```

## MySQL connection

The backend defaults to a local MySQL database named `employee_db`. Configure the connection with these environment variables before starting the API:

```powershell
$env:MYSQL_HOST = "127.0.0.1"
$env:MYSQL_PORT = "3306"
$env:MYSQL_USER = "your_user"
$env:MYSQL_PASSWORD = "your_password"
$env:MYSQL_DATABASE = "employee_db"
python backend/app.py
```

## Header menu configuration

The header menu is loaded from the MySQL `header_menu` table by the backend endpoint
`POST /headerMenu/services/fetchHeaderMenu`. The backend creates the table and inserts the
current default menu structure the first time it starts with an empty table. Later database
changes are returned by the endpoint and displayed in the header without adding Angular
template entries.

To add a visible top-level label, insert only its name:

```sql
INSERT INTO header_menu (menu_name)
VALUES ('New Menu');
```

With only a name, the item appears in the main header and is not clickable. To make it open a
page, provide an Angular route and optional icon:

```sql
INSERT INTO header_menu (menu_name, route, icon_class, menu_order)
VALUES ('Inventory Reports', '/reports/inventory', 'pi pi-chart-bar', 20);
```

To add an item beneath an existing menu, set `parent_id` to the parent's `id`. For example:

```sql
SELECT id FROM header_menu
WHERE menu_name = 'More' AND parent_id IS NULL;

INSERT INTO header_menu (menu_name, route, parent_id, menu_order, placement)
SELECT 'Inventory Reports', '/reports/inventory', id, 6, 'more'
FROM header_menu
WHERE menu_name = 'More' AND parent_id IS NULL;
```

`placement` is `main` for the left side of the header and `more` for the More menu.
`menu_order` controls ordering among siblings.
`is_active = 0` hides an item without deleting it. A route must also exist in Angular's
`app.routes.ts`; adding a menu row does not create the page itself. Refresh the app after
changing the table so the header fetches the latest rows.

## Server-side rendering

The Angular app can also be served through its Node.js/Express SSR server on port `4000` by default. The Flask API remains a separate service.
