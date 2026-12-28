
# HIR Fashion Studio

A modern Fashion Design Management System built to simplify and manage fashion studio operations in one platform.

## About the Project

HIR Fashion Studio is a web-based management system designed for fashion businesses. It helps administrators manage clients, measurements, fashion designs, customer orders, and payments efficiently.

## Features

- **Authentication:** Secure admin login using Supabase Auth.
- **Dashboard:** Overview of studio activities.
- **Client Management:** Create, view, update, and delete client records.
- **Measurements Management:** Record and manage customer body measurements.
- **Design Management:** Manage fashion designs and upload design images.
- **Order Management:** Create and track customer orders.
- **Payment Management:** Record payments and manage financial transactions.
- **Responsive Design:** Works across desktop, tablet, and mobile devices.
- **Access Control:** Protected routes and Supabase Row Level Security (RLS).

## Technologies Used

### Frontend
- React.js
- Vite
- Tailwind CSS v4
- React Router DOM
- Lucide React

### Backend and Database
- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Storage
- Row Level Security (RLS)

## Project Structure

```text
src/
├── components/
├── context/
├── layouts/
├── lib/
├── pages/
├── App.jsx
├── main.jsx
└── index.css
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/hamda-Mohan/hir-fashion-studio.git
```

### 2. Navigate to the project folder

```bash
cd hir-fashion-studio
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Replace the placeholder values with your own Supabase project credentials.

**Never commit your actual environment variables or secret keys to GitHub.**

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Database

The application uses Supabase PostgreSQL to manage:

- Profiles
- Clients
- Measurements
- Designs
- Orders
- Payments
- Refunds
- Customer Credit Transactions

Supabase Row Level Security (RLS) protects database records.

## Project Status

Core application features and CRUD operations have been implemented.

Deployment and further improvements are planned.

## Author

**Hamda Mohamed**

GitHub: [hamda-Mohan](https://github.com/hamda-Mohan)

## License

This project was developed for educational and mentorship purposes.
