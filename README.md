# 🏥 TrueCare: Doctor Appointment System

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![Backend CI](https://img.shields.io/badge/Backend-Node.js-green)]()
[![Frontend CI](https://img.shields.io/badge/Frontend-React-blue)]()
[![MongoDB Atlas](https://img.shields.io/badge/Cloud_DB-MongoDB_Atlas-green)]()

---

## 📌 Project Overview

**TrueCare** is a full-stack web application built using the **MERN Stack** (MongoDB, Express.js, React.js, Node.js). It is designed to streamline the process of booking medical appointments online. 

Whether you are a **Patient** looking for a specialist, a **Doctor** managing your schedule, or an **Admin** overseeing the platform, TrueCare provides a dedicated and secure portal for you.

TrueCare features **Two-Step OTP Verification**, **Identifier-Agnostic Login (Email or SMS)**, **Dual-Control Profile Updates with Admin Approval**, and **Professional Email Notifications**.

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
- **Universal Login:** Log in using either your registered **Email Address** or your **10-digit Mobile Number**.
- **Password Recovery:** Request a 6-digit OTP to your email or phone to securely reset a forgotten password.
- **Profile Management:** Users can upload and update their profile photos (hosted on Cloudinary).
- **Booking Engine:** Browse specialists, book an appointment slot, view upcoming visits, or cancel easily.
- **Secure Payments:** Seamless mock online payment processing integration.
- **Confirmation Modals:** User-friendly confirmation dialogs before destructive actions like cancellation.

### 🩺 **Doctor Portal**
- **Universal Login:** Secure, identifier-agnostic login (Email or Mobile) with unified `+91` phone normalization.
- **Appointment Management:** View patient history, mark appointments as completed, or cancel them with automated email notifications to patients.
- **Dual-Control Profile Updates:** Doctors can request changes to their professional data (Name, Degree, Fees, Speciality, etc.), but updates only go live after **Admin Approval**.
- **OTP-Secured Contact Changes:** Updating Email or Phone requires OTP verification first, preventing unauthorized identity changes.
- **Reason for Update:** Doctors can attach a written note explaining why they are requesting changes, giving admins the context they need for faster decisions.
- **Availability Toggle:** Instant on/off toggle for appointment availability (no approval required).
- **Analytics Dashboard:** Personalized dashboard summarizing total earnings, total patients, and upcoming appointments.

### 🛠️ **Admin Portal**
- **Centralized Control:** Role-restricted admin authentication via hidden `.env` credentials.
- **Doctor Onboarding:** Add new doctors to the platform, complete with image uploads, specialty assignments, and fee setting.
- **Profile Update Approval Queue:** Review, compare (old vs. new data), approve, or reject doctor profile change requests with a single click.
- **Doctor's Note Visibility:** Admins can see the reason/note provided by the doctor for each update request.
- **Platform Management:** Toggle doctor availability globally and manage system compliance.
- **Appointment Oversight:** View and cancel appointments across the entire platform.
- **Global Dashboard:** Comprehensive analytics for all system appointments, total hospital revenue, and doctor performance.

### 📧 **Automated Email Notifications**
- **OTP Emails:** Professional, branded OTP emails for signup, password reset, and contact changes.
- **Appointment Emails:** Booking confirmation, completion summary, and cancellation notices.
- **Profile Update Workflow Emails:**
  - **Request Received:** Sent to the doctor with a comparison table of current vs. requested data and their reason for the change.
  - **Approval Notification:** Sent when admin approves the update.
  - **Rejection Notification:** Sent when admin declines the update.

---

## 🔐 Security & Authentication

TrueCare implements secure authentication using the following methods:

1. **Ephemeral OTP Storage (Self-Destructing Data):** 
   TrueCare uses a dedicated `otpModel` collection with MongoDB's **TTL (Time-To-Live) indexes**. OTPs automatically self-destruct after 5 minutes.
2. **Zero Junk Accounts:** 
   The main `userModel` is only updated *after* a successful OTP verification, preventing bots from creating fake accounts.
3. **Dynamic Notification Routing (Twilio & Nodemailer):** 
   The system detects user input and routes OTPs via **Email (Nodemailer)** or **SMS (Twilio)** accordingly.
4. **Dual-Control Profile Security:**
   Sensitive doctor profile changes require **Admin Approval** before going live. Contact changes (Email/Phone) additionally require **OTP verification** before the request is even submitted.
5. **Unified Phone Normalization:**
   All phone numbers are automatically normalized to `+91` format. Login queries use `$or` search to handle both raw and normalized formats seamlessly.
6. **Strict Input Validation:** 
   Custom Regex enforces 10-digit mobile formats and standard email syntax across all endpoints.
7. **JWT & Bcrypt Encryption:** 
   Passwords are hashed with **bcrypt**. Sessions use stateless **JSON Web Tokens (JWT)**.
8. **Safe Email Handling:**
   All email functions are wrapped in `sendEmailSafe()` to prevent SMTP failures from crashing the application.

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
│   ├── config/               # Cloudinary, MongoDB, Twilio, Email Service setups
│   │   ├── cloudinary.js     # Cloudinary image hosting config
│   │   ├── emailService.js   # All email templates (OTP, Booking, Profile Updates)
│   │   ├── mongodb.js        # Database connection
│   │   └── smsService.js     # Twilio SMS integration
│   ├── controllers/          # Business logic for Admin, Doctor, and User
│   │   ├── adminController.js    # Admin operations & profile update approvals
│   │   ├── doctorController.js   # Doctor auth, appointments & dual-control updates
│   │   └── userController.js     # Patient auth, bookings & profile management
│   ├── middlewares/          # Role-based auth guards & Multer upload logic
│   ├── models/               # Database Schemas
│   │   ├── appointmentModel.js   # Appointment booking data
│   │   ├── doctorModel.js        # Doctor profiles & credentials
│   │   ├── doctorUpdateModel.js  # Pending profile update requests (audit trail)
│   │   ├── otpModel.js           # Ephemeral OTP storage with TTL auto-delete
│   │   └── userModel.js          # Patient profiles & credentials
│   ├── routes/               # URL endpoint definitions
│   │   ├── adminRoute.js     # Admin-only endpoints
│   │   ├── doctorRoute.js    # Doctor portal endpoints
│   │   └── userRoute.js      # Patient endpoints
│   └── server.js             # The main server entry point
│
├── frontend/                 # The Patient-Facing React Application
│   ├── src/components/       # Reusable UI (Navbar, Hero, Doctor Cards, Modals)
│   ├── src/context/          # Global State (AppContext)
│   └── src/pages/            # Full Pages (Home, Login, Profile, Appointments)
│
└── admin-portal/             # The Dashboard React App for Admins & Doctors
    ├── src/layouts/          # Layout wrappers (AdminLayout, DoctorLayout)
    ├── src/context/          # AdminContext & DoctorContext
    └── src/pages/
        ├── admin/            # Admin Views (Dashboard, Add Doctor, Update Requests)
        ├── auth/             # Login, NotAuthorized, NotFound
        └── doctor/           # Doctor Views (Dashboard, Appointments, Profile)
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
git clone https://github.com/Vraj955/TrueCare.git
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

### **🔐 Authentication & OTP Endpoints (Users)**
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/user/send-signup-otp` | Sends a 6-digit OTP for new registrations |
| `POST` | `/api/user/register` | Verifies OTP and creates the patient account |
| `POST` | `/api/user/login` | Authenticates via Email or Mobile Number |
| `POST` | `/api/user/send-reset-otp` | Forgot Password OTP trigger |
| `POST` | `/api/user/verify-reset-otp` | OTP verification returning a temporary reset token |
| `POST` | `/api/user/reset-password` | Securely updates the password |

### **🩺 Doctor Endpoints**
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/doctor/login` | Doctor login (Email or Mobile) |
| `GET`  | `/api/doctor/list` | Public list of all doctors |
| `GET`  | `/api/doctor/profile` | Get current doctor's profile |
| `POST` | `/api/doctor/update-profile` | Request profile update (routes to Admin queue) |
| `GET`  | `/api/doctor/appointments` | Doctor's own appointments |
| `POST` | `/api/doctor/complete-appointment` | Mark appointment as done |
| `POST` | `/api/doctor/cancel-appointment` | Cancel an appointment |
| `GET`  | `/api/doctor/dashboard` | Doctor's analytics dashboard |
| `POST` | `/api/doctor/send-reset-otp` | Doctor forgot password OTP |
| `POST` | `/api/doctor/verify-reset-otp` | Verify doctor reset OTP |
| `POST` | `/api/doctor/reset-password` | Reset doctor password |
| `POST` | `/api/doctor/update-identifier-request` | Request OTP for Email/Phone change |
| `POST` | `/api/doctor/update-identifier-verify` | Verify OTP for contact change |

### **🛠️ Admin Endpoints**
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/admin/login` | Admin authentication |
| `POST` | `/api/admin/add-doctor` | Onboard a new doctor |
| `GET`  | `/api/admin/all-doctors` | List all doctors (no password) |
| `POST` | `/api/admin/change-availability` | Toggle doctor availability |
| `GET`  | `/api/admin/appointments` | All appointments system-wide |
| `POST` | `/api/admin/cancel-appointment` | Cancel any appointment |
| `GET`  | `/api/admin/dashboard` | Global analytics dashboard |
| `GET`  | `/api/admin/update-requests` | Get pending doctor update requests |
| `POST` | `/api/admin/approve-update` | Approve a doctor's profile change |
| `POST` | `/api/admin/reject-update` | Reject a doctor's profile change |

### **👤 User (Patient) Core Endpoints**
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/user/get-profile` | Get logged-in user's profile |
| `POST` | `/api/user/update-profile` | Update user details & profile image |
| `POST` | `/api/user/book-appointment` | Book a time slot with a doctor |
| `GET`  | `/api/user/appointments` | List user's appointments |
| `POST` | `/api/user/cancel-appointment` | Cancel a booking |

---

## 🧪 Testing & Deployment

### Testing
- **Backend API Testing:** Use [Postman](https://www.postman.com/) or Thunder Client to hit the API endpoints on `localhost:8000`.
- **Frontend UI Testing:** Navigate through the app on `localhost:5173`. Try creating an account, booking an appointment, and logging in as an Admin to see the appointment appear!

### Deployment
- **Backend Server:** Deploy the `backend` folder to **Render**, **Railway**, or **Heroku**. Don't forget to add your `.env` variables to the platform's secret settings.
- **Frontend Applications:** Deploy both the `frontend` and `admin-portal` folders to **Vercel** or **Netlify**. Update the `VITE_BACKEND_URL` to point to your new live backend URL.
