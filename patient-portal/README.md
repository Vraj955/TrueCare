# TrueCare - Patient Portal

This repository contains the primary frontend application for the **TrueCare** healthcare management system. It serves as the public-facing patient portal, allowing users to browse specialists, manage profiles, book appointments, and interact with the AI-powered health assistant.

## 🛠️ Technology Stack
- **Framework:** React.js (via Vite)
- **Styling:** Tailwind CSS (Fluid responsive design)
- **Routing:** React Router DOM (Single Page Application architecture)
- **State Management:** React Context API
- **HTTP Client:** Axios (API communication)
- **Notifications:** React Toastify


## 🔑 Core Features

### Smart Authentication & Account Security
- **OTP-Verified Registration:** Two-step signup flow — the server validates all fields and sends an OTP to the user's email/phone. The account is only created after successful OTP verification.
- **Flexible Login:** Patients can authenticate using either their email address or 10-digit mobile number.
- **Forgot Password:** Full 3-step password recovery flow (enter email/phone → verify OTP → set new password) built directly into the login page.
- **Stateless Sessions:** Leverages JSON Web Tokens (JWT) for secure, scalable user authentication.

### Intelligent Doctor Discovery
- **Specialty Filtering:** Patients can seamlessly browse the medical directory and filter doctors by specific specialties (e.g., Dermatologist, Pediatrician).
- **Dynamic Rendering:** Utilizes optimized React state updates to instantly re-render the doctor grid without page reloads, providing a highly responsive browsing experience.
- **Related Doctor Suggestions:** After viewing a doctor's profile, the system suggests other specialists in the same category.

### Real-Time Appointment Engine
- **Live Availability:** Patients select time slots based on the doctor's actual, real-time availability to prevent scheduling conflicts.
- **Transactional Safety:** Implements advanced UI state locks (`isProcessing`) that disable booking interaction during active API requests, mathematically eliminating double-booking edge cases.
- **Payment Confirmation:** In-app payment processing with automated email receipts for completed transactions.

### Patient Profile Management
- **Demographic Control:** Users maintain full control over their personal data, including contact details, gender, and date of birth.
- **Cloud Assets:** Supports direct, secure profile image uploads powered by Cloudinary integrations.
- **OTP-Verified Contact Changes:** Updating a registered email or phone number requires OTP verification on the new contact method — preventing unauthorized account takeover.

### Appointment Dashboard
- **Lifecycle Tracking:** A centralized dashboard tracks upcoming, completed, and cancelled appointments in a clean timeline view.
- **Seamless Cancellations:** Users can securely cancel upcoming visits, which automatically and instantly frees up the doctor's calendar for other patients.
- **Confirmation Modals:** Critical actions like cancellations use confirmation dialogs to prevent accidental clicks.

### AI Healthcare Assistant ("Cura")
- **Context-Aware Engine:** Powered by the Google Gemini API, Cura leverages active session data (like user name and previous bookings) to provide highly personalized guidance.
- **Native Script Support:** Dynamically switches to regional languages (such as Gujarati or Hindi) if requested by the user.
- **Interactive UI Elements:** Renders actionable React UI buttons directly inside the chat interface (e.g., routing users directly to a specialist booking page).
- **Safety Guardrails:** Strictly adheres to predefined system prompts preventing the AI from offering direct diagnoses or prescribing medication.
- **Persistent Floating Widget:** The chatbot is accessible as a floating button on every page — available whenever a patient needs help.

### Modern Responsive Design
- **Mobile-First UX:** Styled entirely with Tailwind CSS, ensuring fluid layouts that work flawlessly on mobile phones during medical emergencies.
- **Instant Feedback:** Incorporates global Toast notifications for immediate success/error feedback on all CRUD operations.
- **Scroll Restoration:** Automatic scroll-to-top on route transitions for a native app-like feel.
- **Custom 404 Page:** Gracefully handles invalid URLs with a branded "page not found" screen.

## 📂 Project Structure

```text
patient-portal/
├── public/           # Static assets (Favicons, logos)
├── src/
│   ├── assets/       # Images, SVGs, and visual resources
│   ├── components/
│   │   ├── Banner.jsx          # Promotional call-to-action banner
│   │   ├── ChatBot.jsx         # Gemini AI chatbot (floating widget)
│   │   ├── ChatMessage.jsx     # Individual chat message renderer
│   │   ├── ConfirmModal.jsx    # Reusable confirmation dialog
│   │   ├── DoctorCard.jsx      # Doctor profile card component
│   │   ├── Footer.jsx          # Site footer with navigation links
│   │   ├── Hero.jsx            # Landing page hero section
│   │   ├── Navbar.jsx          # Global navigation bar
│   │   ├── RelatedDoctors.jsx  # Related doctors suggestions
│   │   ├── ScrollToTop.jsx     # Auto scroll-to-top on route change
│   │   ├── SpecialityMenu.jsx  # Specialty filter navigation
│   │   └── TopDoctors.jsx      # Featured doctors grid
│   ├── context/
│   │   └── AppContext.jsx      # Global state provider (auth, doctors, API)
│   ├── pages/
│   │   ├── About.jsx           # About TrueCare page
│   │   ├── Appointment.jsx     # Individual doctor booking page
│   │   ├── Appointments.jsx    # User's appointment dashboard
│   │   ├── Contact.jsx         # Contact information page
│   │   ├── Doctors.jsx         # Doctor directory with specialty filter
│   │   ├── Home.jsx            # Landing page
│   │   ├── Login.jsx           # Auth page (login, register, forgot password)
│   │   ├── NotFound.jsx        # Custom 404 error page
│   │   └── Profile.jsx         # User profile with OTP-secured updates
│   ├── App.jsx       # Root component and Route configurations
│   ├── index.css     # Global Tailwind styles
│   └── main.jsx      # React DOM rendering entry point
├── tailwind.config.js# Tailwind theme and utility configurations
└── vite.config.js    # Vite bundler configuration
```

## ⚙️ Environment Variables

To run this portal locally, create a `.env` file in the root of the `patient-portal` directory with the following configuration:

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
   *The application will typically run on `http://localhost:5174`.*

---
*This platform brings healthcare directly to the user with a modern, fast, and highly secure interface.*
