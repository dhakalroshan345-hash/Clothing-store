# Clothing Store Management System

A university Software Engineering Testing Assignment project: a MERN-style clothing store admin dashboard with product catalog, inventory control, barcode lookup, point of sale, seasonal discounts, simulated payments, customer loyalty, printable receipts, and sales reports.

## Project structure

```text
SoftwareEnginnering/
├── .gitignore
├── README.md
├── docs/
│   ├── API.md
│   └── TESTING.md
├── backend/
│   ├── .env                 # Set MONGO_URI before starting the API
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── seed.js
│   │   ├── config/db.js
│   │   ├── middleware/{errors.js,validate.js}
│   │   ├── models/{Customer.js,Discount.js,Product.js,Sale.js}
│   │   ├── routes/{cart.js,customers.js,discounts.js,inventory.js,payments.js,products.js,reports.js,sales.js}
│   │   ├── schemas/requests.js
│   │   └── utils/{business.js,http.js}
│   └── test/business.test.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── styles.css
        ├── api/client.js
        ├── components/{Layout.jsx,Loading.jsx,PageHeader.jsx,Toast.jsx}
        ├── pages/{BarcodePage.jsx,CustomersPage.jsx,DashboardPage.jsx,DiscountsPage.jsx,InventoryPage.jsx,PosPage.jsx,ProductsPage.jsx,ReportsPage.jsx}
        └── utils/format.js
```

## Requirements

- Node.js 20.19+ (Node.js 24 LTS/current also works) and npm
- MongoDB Atlas URI or another MongoDB replica set URI
- A modern browser

The backend uses MongoDB transactions for checkout, so its MongoDB deployment must support transactions. MongoDB Atlas supports this; a standalone local `mongod` does not. Do not expose a production database URI or `JWT_SECRET` in source control.

## Setup

Open two terminals from the project root.

### 1. Configure and install the backend

The starter `backend/.env` intentionally has a blank MongoDB URI:

```dotenv
MONGO_URI=
PORT=5000
JWT_SECRET=demo_secret
CLIENT_URL=http://localhost:5173
```

Paste your MongoDB Atlas connection URI after `MONGO_URI=`. In Atlas, create a database user, allow your development IP address in Network Access, and replace the database name in the URI if desired. Keep the URI private.

```powershell
cd backend
npm install
npm run seed
npm run dev
```

`npm run seed` is safe to repeat: it inserts or updates the eight sample products and three seasonal discount campaigns. The API starts at `http://localhost:5000`; check `http://localhost:5000/api/health`.

### 2. Install and start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). To use a non-default API URL, create `frontend/.env.local` with:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

### 3. Verify

```powershell
# backend terminal (optional developer check)
npm test

# frontend terminal
npm run build
```

The assignment checks can be run and viewed in the frontend under **Testing report → Run automated tests**; running `npm test` is optional. See [docs/API.md](./docs/API.md) for endpoints, [docs/TESTING.md](./docs/TESTING.md) for setup/execution instructions, and [docs/TEST_REPORT.md](./docs/TEST_REPORT.md) for the 29-case assignment report and screenshot checklist. Successful checkout and stock-changing cases remain guided so automatic runs do not alter your demo records.

## Demo workflow

1. Review the dashboard and low-stock warnings.
2. Open **Products** to add, edit, search, or delete an item. Barcodes must be unique.
3. Use **Inventory** to add or deduct whole-number stock quantities; deductions cannot take inventory below zero. Edit the reorder threshold separately in **Products → Edit**; low-stock status updates when quantity is at or below that threshold.
4. Open **Barcode lookup** and try a seeded barcode such as `TSH-1001`.
5. In **Discounts**, confirm a campaign exists or add a percentage from 0 to 100.
6. In **Point of sale**, add products, optionally choose a campaign and customer, and choose cash, eSewa simulation, or Khalti simulation. For digital payments, select a success or failure result.
7. Print the generated receipt. Successful sales update inventory and customer loyalty points.
8. Use **Customers** for purchase history and **Sales reports** for daily, weekly, or monthly totals.

## Business rules and demo scope

- Prices and reports use USD for a simple demonstration.
- Loyalty awards one point for each complete $10 of the final paid total. Walk-in sales do not create a customer record or accumulate points.
- Digital payments are simulations only; no real eSewa or Khalti gateway is contacted.
- `JWT_SECRET` is provided as requested but authentication is not implemented because no login/user-management behavior was specified. The demo API should not be exposed publicly without authentication and authorization.
- MongoDB is not bundled. The API reports a clear startup error until `MONGO_URI` is populated.

