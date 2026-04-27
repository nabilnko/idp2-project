# ShopHub E-Commerce Project

ShopHub is a full-stack e-commerce application with a Spring Boot backend and a React frontend. It supports customer browsing, cart and order flow, reviews, user accounts, and admin management features.

## Project Structure

- `reactcart-ecom-backend` - Spring Boot API
- `reactcart-ecom-frontend` - React client

## Requirements

Backend:
- Java 17 or higher
- Maven
- MySQL 8 or higher

Frontend:
- Node.js 16 or higher
- npm

## Backend Setup

Open PowerShell and go to the backend folder:

```powershell
cd "e:\OFFICE WORK\ecommerce website-main file\shophub-no-intent-lock\reactcart-ecom-backend"
```

Generate a JWT secret:

```powershell
$JWT_SECRET = [Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
echo $JWT_SECRET
```

Copy the output and set it in the current PowerShell session:

```powershell
$env:JWT_SECRET = "paste_your_secret_here"
```

Set the other required environment variables if needed:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/ecommerce_db"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your_mysql_password"
$env:CORS_ORIGINS = "http://localhost:3000"
```

If you want email features to work, also set:

```powershell
$env:MAIL_HOST = "smtp.gmail.com"
$env:MAIL_PORT = "587"
$env:MAIL_USERNAME = "your_email@gmail.com"
$env:MAIL_PASSWORD = "your_app_password"
```

Then run the backend:

```powershell
mvn clean compile
mvn spring-boot:run
```

The backend runs on `http://localhost:8080` by default.

## Frontend Setup

Open another PowerShell terminal and go to the frontend folder:

```powershell
cd "e:\OFFICE WORK\ecommerce website-main file\shophub-no-intent-lock\reactcart-ecom-frontend"
```

Install dependencies:

```powershell
npm install
```

Start the frontend:

```powershell
npm start
```

The frontend runs on `http://localhost:3000` by default.

## Email Setup Notes

The backend reads these mail settings from environment variables:

- `MAIL_HOST`
- `MAIL_PORT`
- `MAIL_USERNAME`
- `MAIL_PASSWORD`

Recommended Gmail setup:
- Use a Gmail app password, not your normal login password.
- Keep the backend and frontend running while testing email verification or password reset features.

## Useful Defaults

- Backend URL: `http://localhost:8080`
- Frontend URL: `http://localhost:3000`
- Database: `ecommerce_db`

## What The App Does

Customer features:
- Register and log in
- Browse products
- Add products to cart
- Place orders
- Write reviews
- View order history

Admin features:
- Manage products
- Manage categories
- View orders
- View customers
- See analytics

## Troubleshooting

If the backend fails to start:
- Check that MySQL is running
- Check `JWT_SECRET`
- Check `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`
- Make sure port 8080 is free

If the frontend fails to start:
- Run `npm install`
- Make sure the backend is already running
- Make sure port 3000 is free

## GitHub

This repository contains the cleaned version of the project without the Intent Lock feature.
