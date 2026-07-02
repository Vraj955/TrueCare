# TrueCare - Backend Services

This repository contains the backend services and REST API for the **TrueCare** healthcare management system. It is built to be robust, secure, and highly scalable, managing everything from user authentication and appointment scheduling to AI-driven healthcare assistance.

## 🛠️ Technology Stack

- **Runtime:** Node.js
- **Framework:** Express.js v5
- **Database:** MongoDB (via Mongoose)
- **Authentication:** JSON Web Tokens (JWT) & bcrypt
- **File Storage:** Cloudinary (via Multer)
- **Email & SMS Services:** Nodemailer, Twilio
- **AI Integration:** Google Gemini AI

## 🔑 Key Features

### 1. Authentication & Authorization
- **Role-Based Access Control (RBAC):** Three distinct middleware guards (`authAdmin`, `authDoctor`, `authUser`) enforce separate access levels for Administrators, Doctors, and Patients.
- **Secure Password Handling:** Salted and hashed passwords using `bcrypt`.
- **Stateless Sessions:** Secure API endpoints protected by custom JWT middleware.
- **Flexible Login:** Both patients and doctors can authenticate using either an email address or a 10-digit mobile number.

### 2. Multi-Factor OTP Verification
- **OTP-Verified Registration:** New patients must verify their email/phone via OTP before their account is created (2-step signup flow).
- **Password Recovery:** A reusable, model-agnostic 3-step reset flow (`send OTP → verify OTP → reset password`) works identically for both Patients and Doctors — powered by a shared `passwordService`.
- **Secure Identifier Updates:** When patients or doctors change their email or phone, OTP verification is required on the new contact method before the change is committed.
- **Service Abstraction:** Modular `otpService`, `passwordService`, and `emailHelper` utility classes keep business logic DRY and maintainable.

### 3. Smart AI Chatbot Integration
- **Context-Aware AI:** Powered by the Google Gemini API.
- **Dynamic Prompt Engineering:** The AI is securely fed live database context (available doctors, user appointment history) to provide highly personalized, strict healthcare guidance.
- **Safety Protocols:** Custom prompt guardrails prevent the AI from diagnosing diseases or prescribing medication.
- **Regional Language Support:** Automatically responds in the user's language and script (English, Hindi, Gujarati, etc.).

### 4. Transactional Email System
- **11 Branded HTML Templates:** Professional, hospital-branded email notifications covering the entire user lifecycle:
  - Welcome (Signup) | Login Alert | Signup OTP | Password Reset OTP
  - Appointment Confirmed | Appointment Cancelled | Appointment Completed
  - Payment Receipt | Identifier Update OTP
  - Doctor Profile Update Request | Approved | Rejected
- **Graceful Degradation:** All email calls are wrapped in `sendEmailSafe()` — if SMTP fails, the error is logged but the server and user flow continue uninterrupted.

### 5. Dual-Control Profile Moderation
- **Instant Availability Toggle:** Doctors can toggle their own availability status for emergencies — this updates immediately.
- **Admin Approval Queue:** All other profile changes (fees, degree, speciality, about, image) are saved to a `doctorUpdateModel` pending queue. Admins must review and approve/reject before changes go live.
- **Comparison Emails:** When a doctor submits an update, an email is automatically generated showing the admin a field-by-field old vs. new comparison.

### 6. NoSQL Data Synchronization
- **Retroactive Name Sync:** Appointment records embed snapshots of user and doctor data at booking time. When a patient or doctor later changes their name, `updateMany()` synchronizers retroactively update all historical appointments — preventing the UI from displaying stale "old names."

### 7. Media & Document Management
- **Cloud Storage:** Direct integration with Cloudinary for secure storage of doctor profiles and patient avatars.
- **Organized Asset Management:** Dynamic environment-based folder structuring for clean cloud storage organization.

### 8. Appointment Engine
- **Transactional Integrity:** Slot availability is checked server-side, and booked slots are tracked per-doctor per-date to prevent double-bookings.
- **Centralized Cancel Workflow:** A shared `appointmentService` handles slot release, database updates, and cancellation emails — reused across Patient, Doctor, and Admin cancel actions.
- **Payment Tracking:** In-app payment confirmation with automated email receipts.

### 9. Advanced MongoDB Patterns
- **TTL-Indexed OTP Expiry:** The `otpModel` uses MongoDB's `index: { expires: 300 }` — OTPs are automatically purged after 5 minutes with zero application-level cleanup.
- **Sparse Unique Indexes:** Both `userModel` and `doctorModel` use `{ unique: true, sparse: true }` on the phone field — allowing multiple empty strings while enforcing uniqueness for real phone numbers.
- **User Registration Cap:** A configurable `MAX_USERS` limit prevents uncontrolled growth in demo/staging environments.

## ⚙️ Environment Variables

To run this project locally, create a `.env` file in the root of the `backend` directory with the following configuration:

```env
# Server Configuration
PORT=8000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key

# Cloudinary Integration
CLOUDINARY_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
CLOUDINARY_FOLDER=TrueCare_Uploads

# Admin Initialization
ADMIN_EMAIL=admin@truecare.com
ADMIN_PASSWORD=secure_admin_password
ADMIN_PHONE_NUMBER=admin_number

# Communication Services
EMAIL_USER=your_smtp_email
EMAIL_PASS=your_smtp_password
EMAIL_ENABLED=true

SMS_ENABLED=false
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number

# AI Service
GEMINI_API_KEY=your_google_gemini_api_key
```

## 🚀 Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Development Server**
   ```bash
   npm run server
   ```
   *The server will typically run on `http://localhost:8000`.*

## 📂 Project Structure

```text
backend/
├── config/
│   ├── cloudinary.js       # Cloudinary SDK initialization
│   ├── emailService.js     # 11 branded HTML email templates + transporter
│   ├── mongodb.js          # MongoDB/Mongoose connection
│   └── smsService.js       # Twilio SMS integration
├── controllers/
│   ├── adminController.js  # Admin operations (onboarding, moderation, analytics)
│   ├── chatController.js   # Gemini AI chatbot with dynamic prompt engineering
│   ├── doctorController.js # Doctor auth, profile moderation, appointments
│   └── userController.js   # Patient auth, booking, payments, OTP flows
├── middlewares/
│   ├── authAdmin.js        # JWT guard for Admin routes
│   ├── authDoctor.js       # JWT guard for Doctor routes
│   ├── authUser.js         # JWT guard for Patient routes
│   └── multer.js           # Multipart file upload handler
├── models/
│   ├── appointmentModel.js # Appointment schema with embedded user/doctor snapshots
│   ├── doctorModel.js      # Doctor schema with sparse unique phone index
│   ├── doctorUpdateModel.js# Pending profile update queue for admin approval
│   ├── otpModel.js         # OTP schema with TTL auto-expiry (5 min)
│   └── userModel.js        # User schema with sparse unique phone index
├── routes/
│   ├── adminRoute.js       # Admin endpoints (10 routes)
│   ├── chatRoute.js        # AI chatbot endpoint
│   ├── doctorRoute.js      # Doctor endpoints (13 routes)
│   └── userRoute.js        # Patient endpoints (14 routes)
├── services/
│   ├── appointmentService.js # Shared cancel workflow (slot release + email)
│   ├── dashboardService.js   # Aggregated analytics for Admin & Doctor dashboards
│   ├── otpService.js         # Generate, save, and verify OTPs
│   └── passwordService.js    # Model-agnostic 3-step password reset flow
├── utils/
│   ├── authUtils.js        # JWT, bcrypt, and OTP generation helpers
│   ├── emailHelper.js      # sendEmailSafe() — graceful SMTP failure wrapper
│   └── phoneUtils.js       # Phone normalization to +91 format
├── .env                    # Secret environment variables
└── server.js               # Main application entry point with 404 handler
```

## API Routes Overview

Below is a high-level overview of the exposed REST API endpoints. All protected routes require a JWT token in the request headers (`{ headers: { aToken / dToken / token } }`).

### Admin Routes (`/api/admin`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/login` | Admin authentication |
| `POST` | `/add-doctor` | Add a new doctor (multipart/form-data) |
| `GET` | `/all-doctors` | Retrieve all registered doctors |
| `POST` | `/change-availability` | Toggle a doctor's availability |
| `GET` | `/appointments` | Retrieve all global appointments |
| `POST` | `/cancel-appointment` | Cancel any appointment |
| `GET` | `/dashboard` | Aggregated stats for Admin Dashboard |
| `GET` | `/update-requests` | Fetch pending doctor profile update requests |
| `POST` | `/approve-update` | Approve a profile modification |
| `POST` | `/reject-update` | Reject a profile modification |

### Doctor Routes (`/api/doctor`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/list` | Public — fetch all doctors for patient browsing |
| `POST` | `/login` | Doctor authentication |
| `GET` | `/appointments` | Fetch appointments assigned to logged-in doctor |
| `POST` | `/complete-appointment` | Mark an appointment as completed |
| `POST` | `/cancel-appointment` | Cancel an assigned appointment |
| `GET` | `/dashboard` | Earnings and practice analytics |
| `GET` | `/profile` | Fetch doctor's private profile |
| `POST` | `/update-profile` | Availability updates instantly; other fields route to admin approval (multipart) |
| `POST` | `/send-reset-otp` | Request password reset OTP |
| `POST` | `/verify-reset-otp` | Validate reset OTP |
| `POST` | `/reset-password` | Set new password using verified reset token |
| `POST` | `/update-identifier-request` | Send OTP to verify a new email/phone |
| `POST` | `/update-identifier-verify` | Confirm OTP and update contact method |

### User Routes (`/api/user`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/send-signup-otp` | Send OTP to verify email/phone before registration |
| `POST` | `/register` | Verify OTP and create account |
| `POST` | `/login` | Authenticate via email or 10-digit mobile number |
| `GET` | `/get-profile` | Fetch user's private profile |
| `POST` | `/update-profile` | Update user details (multipart/form-data) |
| `POST` | `/book-appointment` | Schedule a new appointment |
| `GET` | `/appointments` | Fetch user's booking history |
| `POST` | `/cancel-appointment` | Cancel an upcoming appointment |
| `POST` | `/make-payment` | Confirm payment for an appointment |
| `POST` | `/send-reset-otp` | Request password reset OTP |
| `POST` | `/verify-reset-otp` | Validate reset OTP |
| `POST` | `/reset-password` | Set new password using verified reset token |
| `POST` | `/update-identifier-request` | Send OTP to verify a new email/phone |
| `POST` | `/update-identifier-verify` | Confirm OTP and update contact method |

### Chatbot Integration (`/api/chat`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/` | Send prompt to Gemini AI — optional JWT enables personalized context (user profile, appointment history) |

---
*This backend is engineered for performance, security, and clean RESTful design principles.*
