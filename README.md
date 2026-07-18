# 🏥 TrueCare: Healthcare Management System
---

## 🌐 Live Demos
- **Patient Portal:** [https://truecare-patient.vercel.app](https://truecare-patient.vercel.app)
- **Staff Portal (Admin & Doctor):** [https://truecare-staff.vercel.app](https://truecare-staff.vercel.app)

---

## 📌 Project Overview
**TrueCare** is a comprehensive, enterprise-grade healthcare management platform built on the **MERN Stack** (MongoDB, Express.js v5, React.js, Node.js). Designed to streamline hospital operations, it bridges the gap between patients seeking medical care, doctors managing their schedules, and administrators overseeing the platform.

The system is organized into a highly scalable, multi-client architecture:
- **Patient Portal:** A public-facing web app for patients to discover doctors, book appointments, and consult an AI assistant.
- **Staff Portal:** A secure, dual-role dashboard dynamically rendering interfaces for both Doctors (to manage schedules) and Administrators (to manage the platform).
- **RESTful API Backend:** A Node.js server handling authentication, data integrity, third-party integrations, and AI processing.

---

## 📸 User Interface (UI) 

### 🧑‍⚕️ Patient Portal

#### 1. Home & Discovery
> Modern landing page allowing patients to dynamically filter doctors by specialty.

![Patient Home 1](./screenshots/patient-home_1.png)

#### 2. Top Doctors Directory
> Responsive grid of all available doctors with real-time status indicators.

![Patient Home 2](./screenshots/patient-home_2.png)

#### 3. "Cura" AI Chatbot
> Context-aware Gemini AI providing medical guidance in multiple regional languages.

![Cura AI](./screenshots/cura-ai.png)

#### 4. Live Booking System
> Conflict-free real-time slot selection UI that prevents double-booking.

![Appointment Booking](./screenshots/appointment-booking.png)

#### 5. My Appointments
> Centralized hub for patients to view, pay for, and manage upcoming consultations.

![My Appointments](./screenshots/my-appointments.png)

#### 6. Secure Profile Management
> Profile management with Cloudinary image uploads and multi-factor OTP updates.

![Patient Profile](./screenshots/my-profile.png)

---

### 🩺 Doctor Dashboard

#### 7. Private Doctor Dashboard
> Private dashboard where doctors track their earnings and manage their daily schedule.

![Doctor Dashboard](./screenshots/docter-dashboard.png)

#### 8. Doctor Profile
> Interface for doctors to view their current public-facing platform data.

![Doctor Profile](./screenshots/docter-profile.png)

#### 9. Profile Update Requests
> Secure mechanism for doctors to submit fee or credential changes for admin approval.

![Apply for Approval](./screenshots/apply-for-approve.png)

---

### 🛡️ Admin Dashboard

#### 10. Global Admin Dashboard
> High-level analytics showing global statistics, revenue, and active appointments.

![Admin Dashboard](./screenshots/admin-dashboard.png)

#### 11. Doctor Onboarding
> Secure form for administrators to directly onboard new medical professionals.

![Add Doctor](./screenshots/Add-docter.png)

#### 12. Doctor Roster
> Global view allowing admins to instantly toggle doctor platform availability.

![All Doctors](./screenshots/all-docter.png)

#### 13. Profile Moderation Queue
> The administrative approval queue where admins review and approve doctor profile modifications.

![Update Requests](./screenshots/update-requests.png)

---

## 🚀 Key Features

### 👤 Patient Experience (Patient Portal)
- **Intelligent Doctor Discovery:** Filter and browse available doctors by specialty in real-time.
- **Conflict-Free Booking:** Live appointment scheduling with UI transaction locks to prevent double-booking.
- **OTP-Verified Registration:** Two-step signup flow — validates via Email/SMS OTP before account creation.
- **Forgot Password:** Secure 3-step reset flow (send OTP → verify → set new password) via email or mobile.
- **Secure Identifier Updates:** Patients can change their registered email or phone number only after OTP verification on the new contact method.
- **Payment Processing:** In-app payment confirmation with automated email receipts.
- **"Cura" AI Assistant:** A built-in Google Gemini-powered chatbot that provides context-aware guidance and dynamically switches to regional languages (e.g., Gujarati, Hindi).
- **Profile Management:** Securely upload profile images (via Cloudinary) and manage demographic data.

### 🩺 Medical Staff (Doctor Portal)
- **Practice Analytics:** Private dashboard tracking total patients, earnings, and upcoming consultations.
- **Appointment Execution:** Mark appointments as Completed or Cancelled to automatically synchronize the global schedule.
- **Profile Moderation (Dual-Control):** Doctors can instantly toggle their own availability, but changes to fees, degree, or other credentials are routed to a pending admin-approval queue — ensuring platform integrity.
- **Forgot Password:** Full 3-step OTP-based password recovery, identical to patient flow.
- **OTP-Verified Contact Changes:** Doctors update email/phone through the same secure OTP verification pipeline.

### 🛡️ Platform Administration (Admin Portal)
- **Doctor Onboarding:** Directly add new medical professionals to the platform with Cloudinary image uploads.
- **Global Oversight:** View and manage all appointments across the system.
- **Quality Control:** Review, approve, or reject profile update requests submitted by doctors.
- **System Analytics:** Track global revenue, total patient count, and system health in real-time.

### 🔐 Security & Engineering
- **Stateless Authentication:** Role-based access control (RBAC) powered by JSON Web Tokens (JWT) with three distinct middleware guards (`authAdmin`, `authDoctor`, `authUser`).
- **Multi-Factor Verification:** Integrated Twilio (SMS) and Nodemailer (Email) for OTP verification during signup, password resets, and sensitive profile updates.
- **11 Branded Email Templates:** Professional HTML email notifications for every lifecycle event — signup, login alerts, booking confirmations, cancellations, payment receipts, OTP codes, and admin moderation verdicts.
- **NoSQL Data Synchronization:** `updateMany()` synchronizers ensure that when a patient or doctor changes their name, all historical appointment records are retroactively updated, preventing stale data in the UI.
- **Graceful Degradation:** All email calls are wrapped in `sendEmailSafe()` — SMTP failures are caught and logged without crashing the server or blocking the user.
- **Anti-Spam State Management:** Advanced React state locking (`isProcessing`) ensures absolute transactional safety during high-latency API calls.

---

## 🛠️ Technology Stack
- **Frontend Core:** React.js (Vite), Tailwind CSS, React Router DOM
- **Backend Core:** Node.js, Express.js v5
- **Database:** MongoDB, Mongoose (ODM)
- **Integrations:** Google Gemini AI, Cloudinary (Image Hosting), Twilio (SMS), Nodemailer
- **State & Data Fetching:** React Context API, Axios

---

## 📂 Architecture & Directory Structure
```text
TrueCare/
├── backend/                  # The API Server (Node.js/Express)
├── patient-portal/           # The Patient Website (React/Vite)
├── staff-portal/             # The Dual-Role Dashboard for Admins & Doctors (React/Vite)
└── screenshots/              # UI Gallery for documentation
```
*(Note: Detailed feature documentation can be found in the README.md files inside each respective directory).*

---

## 🌐 Core API Endpoints

### Patient Routes (`/api/user`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/send-signup-otp` | Send OTP to verify email/phone before registration |
| `POST` | `/register` | Verify OTP and create account |
| `POST` | `/login` | Authenticate via email or 10-digit mobile number |
| `GET` | `/get-profile` | Fetch authenticated user's profile |
| `POST` | `/update-profile` | Update demographics and profile image (multipart) |
| `POST` | `/book-appointment` | Schedule a new appointment |
| `GET` | `/appointments` | Fetch booking history |
| `POST` | `/cancel-appointment` | Cancel an upcoming appointment |
| `POST` | `/make-payment` | Confirm payment for an appointment |
| `POST` | `/send-reset-otp` | Request password reset OTP |
| `POST` | `/verify-reset-otp` | Validate reset OTP and receive a reset token |
| `POST` | `/reset-password` | Set new password using verified reset token |
| `POST` | `/update-identifier-request` | Send OTP to verify a new email or phone |
| `POST` | `/update-identifier-verify` | Confirm OTP and update contact method |

### Doctor Routes (`/api/doctor`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/list` | Public — fetch all doctors for patient browsing |
| `POST` | `/login` | Authenticate via email or mobile number |
| `GET` | `/appointments` | Fetch appointments assigned to logged-in doctor |
| `POST` | `/complete-appointment` | Mark an appointment as completed |
| `POST` | `/cancel-appointment` | Cancel an assigned appointment |
| `GET` | `/dashboard` | Fetch earnings and practice analytics |
| `GET` | `/profile` | Fetch doctor's private profile |
| `POST` | `/update-profile` | Availability updates instantly; other fields route to admin approval (multipart) |
| `POST` | `/send-reset-otp` | Request password reset OTP |
| `POST` | `/verify-reset-otp` | Validate reset OTP and receive a reset token |
| `POST` | `/reset-password` | Set new password using verified reset token |
| `POST` | `/update-identifier-request` | Send OTP to verify a new email or phone |
| `POST` | `/update-identifier-verify` | Confirm OTP and update contact method |

### Admin Routes (`/api/admin`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/login` | Admin authentication |
| `POST` | `/add-doctor` | Onboard a new doctor (multipart/form-data) |
| `GET` | `/all-doctors` | Fetch all registered doctors |
| `POST` | `/change-availability` | Toggle a doctor's platform availability |
| `GET` | `/appointments` | Retrieve all global appointments |
| `POST` | `/cancel-appointment` | Cancel any appointment |
| `GET` | `/dashboard` | Aggregated platform statistics |
| `GET` | `/update-requests` | Fetch pending doctor profile update requests |
| `POST` | `/approve-update` | Approve a profile modification |
| `POST` | `/reject-update` | Reject a profile modification |

### AI Chatbot Route (`/api/chat`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/` | Send prompt to Gemini AI — accepts optional JWT for personalized context (user data, appointment history) |

---

## 🔧 Installation & Setup Guide

### 1. Clone the repository:
```bash
git clone https://github.com/Vraj955/TrueCare.git
cd TrueCare
```

### 2. Backend Setup:
Open a terminal and navigate to the backend directory:
```bash
cd backend
npm install
```
Create a `.env` file inside the `backend` folder:
```env
PORT=8000
MONGODB_URI="mongodb+srv://<username>:<password>@cluster0.mongodb.net"
JWT_SECRET="your_random_secret_key"
CLOUDINARY_NAME="your_cloudinary_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"
CLOUDINARY_FOLDER="TrueCare_Uploads"
ADMIN_EMAIL="your_admin_email_here@example.com"
ADMIN_PASSWORD="your_secure_admin_password_here"
ADMIN_PHONE_NUMBER="your_admin_phone_number_here"
EMAIL_ENABLED=true
EMAIL_USER="your_system_email_here@example.com"
EMAIL_PASS="your_email_app_password_here"
GEMINI_API_KEY="your_gemini_api_key_here"
SMS_ENABLED=true
TWILIO_ACCOUNT_SID="your_twilio_account_sid_here"
TWILIO_AUTH_TOKEN="your_twilio_auth_token_here"
TWILIO_PHONE_NUMBER="your_twilio_phone_number_here"
```
Start the backend server:
```bash
npm run server
```

### 3. Patient Portal Setup:
Open a new terminal and navigate to the patient portal:
```bash
cd patient-portal
npm install
```
Create a `.env` file inside `patient-portal`:
```env
VITE_BACKEND_URL=http://localhost:8000
```
Start the patient portal:
```bash
npm run dev
```

### 4. Staff Portal Setup:
Open a third terminal and navigate to the staff portal:
```bash
cd staff-portal
npm install
```
Create a `.env` file inside `staff-portal`:
```env
VITE_BACKEND_URL=http://localhost:8000
```
Start the staff dashboard:
```bash
npm run dev
```
