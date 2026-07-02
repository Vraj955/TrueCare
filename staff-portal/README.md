# TrueCare - Staff Portal (Admin & Doctor)

This repository contains the administrative frontend for the **TrueCare** healthcare management system. It uses a **Dual-Role Architecture**, meaning it dynamically serves completely different dashboards depending on whether an Administrator or a Doctor logs in.

## 🛠️ Technology Stack
- **Framework:** React.js (via Vite)
- **Styling:** Tailwind CSS
- **Routing:** React Router DOM (Protected Routes)
- **State Management:** React Context API (AdminContext & DoctorContext)
- **HTTP Client:** Axios
- **Notifications:** React Toastify

## 🔑 Core Features

### Dual-Role Architecture
- **Unified Codebase:** A single, maintainable React application that dynamically serves two entirely distinct dashboards based on user role.
- **Protected Routing:** Verifies the active JWT token type (`aToken` vs `dToken`) and actively prevents cross-role access using React Router boundaries. Attempting to access `/admin/*` while logged in as a Doctor displays a "Not Authorized" page — and vice versa.
- **Dynamic Metadata:** Automatically updates the browser tab title to "Admin Portal", "Doctor Portal", or "Staff Login" based on the active session.
- **Dedicated Layouts:** Separate `AdminLayout` and `DoctorLayout` components isolate role-specific sidebar navigation, ensuring clean separation of concerns.

### Administrator Operations
- **Doctor Onboarding:** Allows administrators to add new medical professionals via complex multipart forms featuring integrated Cloudinary asset management.
- **Global Oversight:** Provides admins with the authority to view, filter, and cancel any appointment across the entire platform.
- **Availability Controls:** Admins can instantly toggle a doctor's active status, marking them unavailable during leave or emergencies.

### Doctor Dashboard & Practice Management
- **Localized Analytics:** Doctors receive a private, focused view of their own practice, including total earnings and patient counts.
- **Appointment Execution:** Doctors manage their daily schedule by marking patient visits as either "Completed" or "Cancelled," which instantly synchronizes with the global database.
- **Comprehensive Profile Management:** A full-featured profile page where doctors can view their public data, toggle availability instantly, and submit updates (fees, degree, speciality, image) for admin approval.
- **Forgot Password:** Full 3-step OTP-based password recovery flow (enter email/phone → verify OTP → set new password) built into the login page.
- **OTP-Verified Contact Changes:** Doctors can securely update their registered email or phone number through OTP verification on the new contact method.

### Profile Moderation Workflow
- **Quality Control:** To maintain platform integrity, doctors cannot arbitrarily change critical information like consultation fees or primary specialties.
- **Approval Queues:** When a doctor updates their profile, the changes enter a "Pending" state. Administrators must review, approve, or reject these modifications before they are pushed live to the patient portal.
- **Comparison Emails:** Submitting an update automatically sends the doctor a professional email showing a field-by-field comparison of old vs. new values.
- **Moderation Notifications:** Doctors receive email notifications when their update is approved or rejected by an admin.

### Enterprise-Grade Transactional Safety
- **Anti-Spam State Management:** Implements advanced `cancellingId` and `processingId` patterns to prevent database inconsistencies caused by accidental double-clicks in fast-paced clinical environments.
- **UI Locking:** Whenever a critical action is triggered, the specific button locks into a disabled, grayed-out "Processing" state to guarantee that only a single API request executes at a time.

### Aggregated Platform Analytics
- **Real-Time Metrics:** The Admin dashboard automatically aggregates high-level platform statistics into clean, color-coded visual cards.
- **Lifecycle Visualization:** Displays the current distribution of pending, completed, and cancelled appointments across the entire clinic.

## 📂 Project Structure

```text
staff-portal/
├── public/           # Static assets
├── src/
│   ├── assets/       # Images, SVGs, and visual resources
│   ├── components/
│   │   ├── DoctorCard.jsx    # Doctor profile card for admin views
│   │   ├── Navbar.jsx        # Top navigation bar with logout
│   │   └── Sidebar.jsx       # Role-aware sidebar navigation
│   ├── context/
│   │   ├── AdminContext.jsx  # Admin state (token, doctors, appointments)
│   │   ├── AppContext.jsx    # Shared app-level state (API URL)
│   │   └── DoctorContext.jsx # Doctor state (token, appointments, profile)
│   ├── layouts/
│   │   ├── AdminLayout.jsx   # Admin route wrapper (Navbar + Sidebar + Outlet)
│   │   └── DoctorLayout.jsx  # Doctor route wrapper (Navbar + Sidebar + Outlet)
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── AddDoctor.jsx       # Doctor onboarding form (multipart)
│   │   │   ├── AllAppointments.jsx  # Global appointment management
│   │   │   ├── Dashboard.jsx        # Admin analytics dashboard
│   │   │   ├── DoctorUpdates.jsx    # Profile moderation approval queue
│   │   │   └── DoctorsList.jsx      # Doctor roster with availability toggles
│   │   ├── doctor/
│   │   │   ├── DoctorAppointments.jsx # Doctor's appointment schedule
│   │   │   ├── DoctorDashboard.jsx    # Earnings and practice analytics
│   │   │   └── DoctorProfile.jsx      # Full profile management with OTP-secured updates
│   │   └── auth/
│   │       ├── Login.jsx           # Dual-role login with forgot password flow
│   │       ├── NotAuthorized.jsx   # Cross-role access guard page
│   │       └── NotFound.jsx        # Custom 404 error page
│   ├── App.jsx       # Root component and Route configurations
│   ├── index.css     # Global Tailwind styles
│   └── main.jsx      # React DOM rendering entry point
├── tailwind.config.js# Tailwind theme and utility configurations
└── vite.config.js    # Vite bundler configuration
```

## ⚙️ Environment Variables

To run this portal locally, create a `.env` file in the root of the `staff-portal` directory with the following configuration:

```env
VITE_BACKEND_URL=http://localhost:8000
```

## 🚀 Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Development Server**
   ```bash
   npm run dev
   ```
   *The application will typically run on `http://localhost:5173`.*

---
*This dashboard is designed to provide a seamless, secure, and professional administrative experience for healthcare providers.*
