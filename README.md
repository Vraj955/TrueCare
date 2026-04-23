# 🏥 TrueCare: Doctor Appointment System

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![Backend CI](https://img.shields.io/badge/Backend-Node.js-green)]()
[![Frontend CI](https://img.shields.io/badge/Frontend-React-blue)]()
[![MongoDB Atlas](https://img.shields.io/badge/Cloud_DB-MongoDB_Atlas-green)]()

---

## 📌 Project Overview

**TrueCare** is a full-stack web application built using the **MERN Stack** (MongoDB, Express.js, React.js, Node.js). It is designed to streamline the process of booking medical appointments online. 

Whether you are a **Patient** looking for a specialist, a **Doctor** managing your schedule, or an **Admin** overseeing the platform, TrueCare provides a dedicated and secure portal for you.

TrueCare features **Two-Step OTP Verification**, **Identifier-Agnostic Login (Email or SMS)**, and secure session management.

---

## 📋 Table of Contents

1. [Key Features](#-key-features)
2. [Security & Authentication](#-security--authentication)
3. [Tech Stack](#-tech-stack)
4. [Project Structure](#-project-structure)
5. [Installation & Setup](#-installation--setup-guide)
6. [API Reference](#-api-reference)
7. [Testing & Deployment](#-testing--deployment)

---

## 🚀 Key Features

### 👤 **Patient (User) Experience**
- **Smart Registration:** A 2-step OTP-secured signup process ensures that only verified users can create accounts.
- **Universal Login:** Forget your username? No problem. Log in using either your registered **Email Address** or your **10-digit Mobile Number**.
- **Password Recovery:** Request a 6-digit OTP to your email or phone to securely reset a forgotten password.
- **Profile Management:** Users can upload and update their profile photos (hosted on Cloudinary).
- **Booking Engine:** Browse specialists, book an appointment slot, view upcoming visits, or cancel easily.
- **Secure Payments:** Seamless mock online payment processing integration.

### 🩺 **Doctor Portal**
- **Universal Login:** Secure, identifier-agnostic login (Email or Mobile).
- **Appointment Management:** View patient history, mark appointments as completed, or cancel them if necessary.
- **Professional Profile:** Doctors can update their consultation fees, availability status, clinic address, and profile imagery.
- **Analytics Dashboard:** Access to a personalized dashboard summarizing total earnings, total patients, and upcoming appointments.

### 🛠️ **Admin Portal**
- **Centralized Control:** Role-restricted admin authentication via hidden `.env` credentials.
- **Doctor Onboarding:** Add new doctors to the platform, complete with image uploads, specialty assignments, and fee setting.
- **Platform Management:** Toggle doctor availability globally and manage system compliance.
- **Global Dashboard:** Comprehensive analytics for all system appointments, total hospital revenue, and doctor performance.

---

## 🔐 Security & Authentication

TrueCare implements secure authentication using the following methods:

1. **Ephemeral OTP Storage (Self-Destructing Data):** 
   Instead of storing temporary OTP codes in the main User database, TrueCare uses a dedicated `otpModel` collection. This collection utilizes MongoDB's **TTL (Time-To-Live) indexes**. The moment an OTP is generated, a 5-minute countdown begins. After 5 minutes, the database automatically deletes the OTP.
2. **Zero Junk Accounts:** 
   The main `userModel` is only updated *after* a successful OTP verification. This prevents malicious bots from filling your database with fake, unverified accounts.
3. **Dynamic Notification Routing (Twilio & Nodemailer):** 
   The system intelligently detects user input. If a user enters an email, it sends the OTP via Email using **Nodemailer**. If they enter a mobile number, it uses **Twilio** to send an SMS text message.
4. **Strict Input Validation:** 
   Custom Regex algorithms strictly enforce 10-digit mobile formats and standard email syntax across all authentication endpoints. If a user types an invalid format, the server blocks it immediately.
5. **JWT & Bcrypt Encryption:** 
   All passwords are mathematically hashed using **bcrypt** before being saved. Upon login, the system generates stateless **JSON Web Tokens (JWT)** to keep users logged in securely without tracking session cookies.

---

## 🛠️ Tech Stack

### **Backend (Server)**
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB & Mongoose ORM
- **Security:** JSON Web Tokens (JWT), bcrypt, Validator
- **Integrations:** Twilio (SMS), Nodemailer (Email), Cloudinary (Cloud Image Hosting)
- **File Handling:** Multer (Middleware for image uploads)

### **Frontend (Patient & Admin Web Apps)**
- **Framework:** React.js
- **Build Tool:** Vite (for lightning-fast compilation)
- **Styling:** Tailwind CSS (Utility-first, fully responsive design)
- **Networking:** Axios (HTTP client for API requests)
- **Routing:** React Router DOM
- **UX Enhancements:** React Toastify (for elegant popup notifications)

---

## 📁 Project Structure

TrueCare is organized as a "Monorepo" containing three separate main applications:

```text
📦 TRUECARE
├── backend/                  # The Express/Node API Server
│   ├── config/               # Cloudinary, MongoDB, Twilio, Nodemailer setups
│   ├── controllers/          # Business logic for Admin, Doctor, and User
│   ├── middlewares/          # Role-based auth guards & Multer upload logic
│   ├── models/               # Database Schemas (User, Doctor, Appointment, OTP)
│   ├── routes/               # URL endpoint definitions
│   └── server.js             # The main server entry point
│
├── frontend/                 # The Patient-Facing React Application
│   ├── src/components/       # Reusable UI (Navbar, Hero, Doctor Cards)
│   ├── src/context/          # Global State (AppContext)
│   └── src/pages/            # Full Pages (Home, Login, Profile, Appointments)
│
└── admin-portal/             # The Dashboard React App for Admins & Doctors
    ├── src/components/       # Dashboard specific UI
    ├── src/context/          # AdminContext & DoctorContext
    └── src/pages/            # Dashboard Views (Add Doctor, Financial Analytics)
```

---

## 🔧 Complete Installation & Setup Guide

Follow these steps exactly to run TrueCare on your local machine.

### 1. Prerequisites
You must have the following installed or set up:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MongoDB Atlas Account](https://www.mongodb.com/cloud/atlas) (For your database)
- [Cloudinary Account](https://cloudinary.com/) (For image hosting)
- [Twilio Account](https://www.twilio.com/) (For SMS - Optional, can be disabled)

### 2. Clone the Repository
```bash
git clone https://github.com/your-username/TrueCare.git
cd TrueCare
```

### 3. Backend Setup
Open a terminal and navigate to the backend folder:
```bash
cd backend
npm install
```

Create a file named `.env` inside the `backend` folder and paste this configuration:
```env
# Server Config
PORT=8000
MONGODB_URI="mongodb+srv://<your_username>:<your_password>@cluster0.mongodb.net"
JWT_SECRET="make_up_a_random_secret_password_here"

# Cloudinary Config (For profile pictures)
CLOUDINARY_NAME="your_cloudinary_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"

# Super-Admin Credentials (To log into the Admin Portal)
ADMIN_EMAIL="admin@truecare.com"
ADMIN_PASSWORD="admin_password"

# Nodemailer Config (For Emails)
EMAIL_ENABLED=true
EMAIL_USER="your_gmail_address@gmail.com"
EMAIL_PASS="your_gmail_app_password"

# Twilio Config (For SMS)
SMS_ENABLED=true
TWILIO_ACCOUNT_SID="your_twilio_sid"
TWILIO_AUTH_TOKEN="your_twilio_token"
TWILIO_PHONE_NUMBER="+1234567890"
```

Start the backend server:
```bash
npm run server
```

### 4. Patient Frontend Setup
Open a **new** terminal and navigate to the frontend folder:
```bash
cd frontend
npm install
```

Create a file named `.env` inside the `frontend` folder:
```env
VITE_BACKEND_URL="http://localhost:8000"
```

Start the React web app:
```bash
npm run dev
```

### 5. Admin Portal Setup
Open a **third** terminal and navigate to the admin-portal folder:
```bash
cd admin-portal
npm install
```

Create a file named `.env` inside the `admin-portal` folder:
```env
VITE_BACKEND_URL="http://localhost:8000"
```

Start the Admin/Doctor dashboard:
```bash
npm run dev
```

---

## 🌐 Comprehensive API Reference

Below are the most critical endpoints powering the application.

### **🔐 Authentication & OTP Endpoints (Users & Doctors)**
- `POST /api/user/send-signup-otp` - Validates input and sends a 6-digit OTP for new registrations.
- `POST /api/user/register` - Verifies the OTP, hashes the password, and officially creates the patient account.
- `POST /api/user/login` - Authenticates via Email OR 10-digit Mobile Number.
- `POST /api/user/send-reset-otp` - Universal Forgot Password trigger.
- `POST /api/user/verify-reset-otp` - OTP verification yielding a 10-minute temporary `resetToken`.
- `POST /api/user/reset-password` - Updates the password securely in the database.
*(Identical mirrored endpoints exist under `/api/doctor/` for physician access).*

### **👨‍⚕️ Core Application Endpoints**
- `GET /api/user/get-profile` - Fetches the logged-in user's profile data.
- `POST /api/user/update-profile` - Updates user details and uploads new profile images to Cloudinary.
- `POST /api/user/book-appointment` - Locks in a time slot with a specific doctor.
- `GET /api/doctor/list` - Public endpoint to retrieve all available doctors.
- `POST /api/admin/add-doctor` - Admin-only route to onboard a new doctor.
- `GET /api/admin/dashboard` - Fetches global analytics for the Admin portal.

---

## 🧪 Testing & Deployment

### Testing
- **Backend API Testing:** Use [Postman](https://www.postman.com/) or Thunder Client to hit the API endpoints on `localhost:8000`.
- **Frontend UI Testing:** Simply navigate through the app on `localhost:5173`. Try creating an account, booking an appointment, and logging in as an Admin to see the appointment appear!

### Deployment
- **Backend Server:** Deploy the `backend` folder to **Render**, **Railway**, or **Heroku**. Don't forget to add your `.env` variables to the platform's secret settings.
- **Frontend Applications:** Deploy both the `frontend` and `admin-portal` folders to **Vercel** or **Netlify**. Update the `VITE_BACKEND_URL` to point to your new live backend URL.
