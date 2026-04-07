# JerseyKart India

Full-stack sports jersey store for the Indian market with:

- MongoDB-backed persistence
- Customer storefront
- Admin dashboard for products and order status
- JWT auth with `customer` and `admin` roles
- India-focused checkout fields and INR pricing
- Deploy-ready Express server with static frontend

## Local setup

1. Install MongoDB locally or create a MongoDB Atlas cluster.
2. Copy `.env.example` to `.env`.
3. Update `MONGODB_URI`, `JWT_SECRET`, and `ADMIN_PASSWORD`.
4. Run:

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5000`.

## Default admin

- Email: value from `ADMIN_EMAIL`
- Password: value from `ADMIN_PASSWORD`

The admin account is created automatically on first boot.

## Main API routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/products`
- `GET /api/products/:productId`
- `GET /api/products/:productId/recommendations`
- `GET /api/cart`
- `POST /api/cart/items`
- `PATCH /api/cart/items/:productId`
- `DELETE /api/cart/items/:productId`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:orderId/invoice`
- `GET /api/admin/stats`
- `POST /api/admin/products`
- `PATCH /api/admin/products/:productId`
- `DELETE /api/admin/products/:productId`
- `GET /api/admin/orders`
- `PATCH /api/admin/orders/:orderId/status`
- `GET /api/admin/reports/inventory`

For `PATCH /api/cart/items/:productId` and `DELETE /api/cart/items/:productId`, send the jersey `size` in the JSON body.

## Python in the backend

This project now includes a Python-powered backend feature:

- [python_service/reporting.py](C:/VibeCoding/python_service/reporting.py)
- [python_service/generate_inventory_report.py](C:/VibeCoding/python_service/generate_inventory_report.py)

The Node admin API calls Python through [src/utils/pythonReportRunner.js](C:/VibeCoding/src/utils/pythonReportRunner.js) to generate an inventory report from live database data, save it to the local `reports` folder, and return the result through `GET /api/admin/reports/inventory`.

The Python side explicitly demonstrates:

- Functions
- Classes
- Inheritance
- File handling
- Exception handling

Additional Python-powered backend features:

- Invoice generation for orders through `GET /api/orders/:orderId/invoice`
- Product recommendation logic through `GET /api/products/:productId/recommendations`

## Deploy online

This repo includes:

- [Dockerfile](C:/VibeCoding/Dockerfile)
- [render.yaml](C:/VibeCoding/render.yaml)

Suggested deployment flow:

1. Push the project to GitHub.
2. Create a MongoDB Atlas database.
3. Create a Render web service from the repo.
4. Set `MONGODB_URI` and `ADMIN_PASSWORD` in Render.
5. Deploy.

## Frontend

The storefront and admin UI are served from:

- [public/index.html](C:/VibeCoding/public/index.html)
- [public/styles.css](C:/VibeCoding/public/styles.css)
- [public/app.js](C:/VibeCoding/public/app.js)
