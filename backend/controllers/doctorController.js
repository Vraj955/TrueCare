import validator from "validator";
import doctorModel from "../models/doctorModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import {
  sendAppointmentCompletedEmail,
  sendOtpEmail,
  sendCancellationEmail,
} from "../config/emailService.js";
import { sendOtpSms } from "../config/smsService.js";

// ── helper: send emails safely without breaking main flow ────────
const sendEmailSafe = async (fn) => {
  if (process.env.EMAIL_ENABLED !== "true") return;
  try {
    await fn();
  } catch (err) {
    console.error("Email sending failed:", err.message);
  }
};

const changeAvailability = async (req, res) => {
  try {
    const { docId } = req.body;
    const docData = await doctorModel.findById(docId);
    await doctorModel.findByIdAndUpdate(docId, {
      available: !docData.available,
    });
    res.status(200).json({
      success: true,
      message: "Doctor availability status changed successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const doctorList = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select(["-password", "-email"]);
    res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API for doctor login
const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email/mobile number and password.",
      });
    }

    // determine if identifier is email or phone
    let doctor;
    const isEmailInput = validator.isEmail(email);
    const isPhoneInput = /^\d{10}$/.test(email);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    if (isEmailInput) {
      doctor = await doctorModel.findOne({ email });
    } else {
      doctor = await doctorModel.findOne({ phone: `+91${email}` });
    }

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "No doctor account found with this email or mobile number.",
      });
    }

    const isMatch = await bcrypt.compare(password, doctor.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Password is incorrect",
      });
    }

    const token = jwt.sign(
      { id: doctor._id },
      process.env.JWT_SECRET,
    );

    res.status(200).json({
      success: true,
      token,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: error.message,
    });
  }
};

// API to get doctor's own appointments only
const appointmentsDoctor = async (req, res) => {
  try {
    const { docId } = req.user;
    const appointments = await appointmentModel.find({ docId });

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API to make appointment completed for doctor portal
const appointmentComplete = async (req, res) => {
  try {
    const { docId } = req.user;
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    if (appointmentData && appointmentData.docId.toString() === docId) {
      await appointmentModel.findByIdAndUpdate(appointmentId, {
        isCompleted: true,
      });

      // ✅ Appointment completed email
      await sendEmailSafe(() =>
        sendAppointmentCompletedEmail({
          userName: appointmentData.userData.name,
          userEmail: appointmentData.userData.email,
          docName: appointmentData.docData.name,
          speciality: appointmentData.docData.speciality,
          slotDate: appointmentData.slotDate,
          slotTime: appointmentData.slotTime,
        }),
      );

      return res.status(200).json({
        success: true,
        message: "Appointment Completed.",
      });
    } else {
      return res.status(403).json({
        success: false,
        message: "Unauthorized action.",
      });
    }
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API to make appointment cancel for doctor portal
const appointmentCancel = async (req, res) => {
  try {
    const { docId } = req.user;
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    if (appointmentData && appointmentData.docId.toString() === docId) {
      await appointmentModel.findByIdAndUpdate(appointmentId, {
        cancelled: true,
      });

      // releasing doctor slot
      const { slotDate, slotTime } = appointmentData;
      const doctorData = await doctorModel.findById(docId).select("-password");
      if (doctorData) {
        let slots_booked = doctorData.slots_booked;
        if (slots_booked[slotDate]) {
          slots_booked[slotDate] = slots_booked[slotDate].filter(
            (time) => time !== slotTime,
          );

          await doctorModel.findByIdAndUpdate(docId, { slots_booked });
        }

        // ✅ Doctor cancellation email to user
        const userData = await userModel.findById(appointmentData.userId).select("-password");
        if (userData && userData.email) {
          await sendEmailSafe(() =>
            sendCancellationEmail({
              userName: userData.name,
              userEmail: userData.email,
              docName: doctorData.name,
              speciality: doctorData.speciality,
              slotDate: appointmentData.slotDate,
              slotTime: appointmentData.slotTime,
              fees: appointmentData.amount,
              paymentDone: appointmentData.payment,
            })
          );
        }
      }

      return res.status(200).json({
        success: true,
        message: "Appointment Cancelled.",
      });
    } else {
      return res.status(403).json({
        success: false,
        message: "Unauthorized action.",
      });
    }
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API to get dashboard data for doctor portal
const doctorDashboard = async (req, res) => {
  try {
    const { docId } = req.user;

    const appointments = await appointmentModel.find({ docId });

    let earning = 0;
    appointments.map((item) => {
      if ((item.isCompleted || item.payment) && !item.cancelled) {
        earning += item.amount;
      }
    });

    let patients = [];
    appointments.map((item) => {
      if (!patients.includes(item.userId)) {
        patients.push(item.userId);
      }
    });

    const dashData = {
      earning,
      appointments: appointments.length,
      patients: patients.length,
      latestAppointments: appointments.reverse().slice(0, 5),
    };

    res.status(200).json({
      success: true,
      dashData,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API to get doctor profile for doctor portal
const doctorProfile = async (req, res) => {
  try {
    const { docId } = req.user;

    const profileData = await doctorModel.findById(docId).select("-password");

    if (!profileData) {
      return res.status(404).json({ success: false, message: "Doctor not found. Auth Failed." });
    }

    res.status(200).json({
      success: true,
      profileData,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API to update doctor profile for doctor portal
const updateDoctorProfile = async (req, res) => {
  try {
    const { docId } = req.user;
    const { fees, address, available } = req.body;

    await doctorModel.findByIdAndUpdate(docId, { fees, address, available });

    res.status(200).json({
      success: true,
      message: "Doctor Profile Updated.",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// API to send OTP for forgot password (doctor)
const sendResetOtpDoctor = async (req, res) => {
  try {
    const { email } = req.body; // 'email' field is used for both email and phone from frontend state

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email or mobile number is required." });
    }

    let doctor;
    const isEmailInput = validator.isEmail(email);
    const isPhoneInput = /^\d{10}$/.test(email);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    if (isEmailInput) {
      doctor = await doctorModel.findOne({ email });
    } else {
      doctor = await doctorModel.findOne({ phone: `+91${email}` });
    }

    if (!doctor) {
      return res
        .status(404)
        .json({
          success: false,
          message: "No doctor account found with this email or mobile number.",
        });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = Date.now() + 90 * 1000; // 90 seconds (1:30)

    await doctorModel.findByIdAndUpdate(doctor._id, {
      resetOtp: otp,
      resetOtpExpiry: expiry,
    });

    if (isEmailInput && doctor.email) {
      await sendEmailSafe(() =>
        sendOtpEmail({
          userName: doctor.name,
          userEmail: doctor.email,
          otp,
        }),
      );
    } else if (!isEmailInput && doctor.phone) {
      await sendOtpSms({ phone: doctor.phone, otp });
    }

    res.status(200).json({ success: true, message: "OTP sent successfully." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to verify OTP and return resetToken (doctor)
const verifyResetOtpDoctor = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email/Mobile and OTP are required." });
    }

    let doctor;
    const isEmailInput = validator.isEmail(email);
    const isPhoneInput = /^\d{10}$/.test(email);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    if (isEmailInput) {
      doctor = await doctorModel.findOne({ email });
    } else {
      doctor = await doctorModel.findOne({ phone: `+91${email}` });
    }

    if (!doctor) {
      return res
        .status(404)
        .json({
          success: false,
          message: "No doctor account found with this email or mobile number.",
        });
    }

    if (doctor.resetOtp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP." });
    }

    if (Date.now() > doctor.resetOtpExpiry) {
      return res
        .status(400)
        .json({
          success: false,
          message: "OTP has expired. Please request a new one.",
        });
    }

    // ✅ OTP correct — generate short-lived reset token
    const resetToken = jwt.sign({ id: doctor._id }, process.env.JWT_SECRET, {
      expiresIn: "10m",
    });

    // delete OTP immediately — one time use only
    await doctorModel.findByIdAndUpdate(doctor._id, {
      resetOtp: "",
      resetOtpExpiry: 0,
    });

    res.status(200).json({ success: true, resetToken });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to reset password using resetToken (doctor)
const resetPasswordDoctor = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required." });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res
        .status(400)
        .json({
          success: false,
          message: "Reset session expired. Please start again.",
        });
    }

    if (newPassword.length < 8) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must be at least 8 characters.",
        });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await doctorModel.findByIdAndUpdate(decoded.id, {
      password: hashedPassword,
    });

    res
      .status(200)
      .json({ success: true, message: "Password reset successfully." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export {
  changeAvailability,
  doctorList,
  loginDoctor,
  appointmentsDoctor,
  appointmentComplete,
  appointmentCancel,
  doctorDashboard,
  doctorProfile,
  updateDoctorProfile,
  sendResetOtpDoctor,
  verifyResetOtpDoctor,
  resetPasswordDoctor,
};
