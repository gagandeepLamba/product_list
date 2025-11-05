 Product Listing Module

 Overview
This is a simple product listing module with a React frontend, Node.js/Express backend, and SQLite database.
It allows users to view products and authenticated admins to add new products to the inventory.

 Tech Stack Justification
- **React**: For building a responsive, component-based user interface with fast rendering
- **Node.js/Express**: Lightweight REST API framework for backend services
- **SQLite**: Simple file-based database for easy local development (can be swapped for MySQL/PostgreSQL in production)
- **Axios**: Promise-based HTTP client for API requests
- **CORS**: Enables cross-origin requests between frontend and backend

 How to Run Locally
1. Install dependencies and start the server:
```bash
# in /server
npm install
npm start
```

2. In another terminal, install dependencies and start the client:
```bash
# in /client
npm install
npm run dev
```

The server runs on port 5001 and the client runs on port 3000.

To access the admin features, use the following credentials:
- Username: `admin`
- Password: `password123`

API Endpoints
- `POST /login` - Admin login with username/password
- `GET /products` - Returns list of all products with pagination and filtering
- `GET /categories` - Returns all unique product categories
- `POST /products` - Creates a new product (requires authentication)

