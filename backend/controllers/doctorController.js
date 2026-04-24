import validator from "validator";
import doctorModel from "../models/doctorModel.js";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import doctorUpdateModel from "../models/doctorUpdateModel.js";
import otpModel from "../models/otpModel.js";
import {
  sendAppointmentCompletedEmail,
  sendOtpEmail,
  sendCancellationEmail,
  sendIdentifierUpdateOtpEmail,
  sendDoctorProfileUpdateRequestEmail,
} from "../config/emailService.js";
import { sendOtpSms } from "../config/smsService.js";

// Safely send emails without blocking execution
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

// Doctor login authentication
const loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email/mobile number and password.",
      });
    }

    // Search by email or phone (handles +91 prefix)
    const doctor = await doctorModel.findOne({
      $or: [
        { email },
        { phone: email },
        { phone: `+91${email}` }
      ]
    });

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

// Get appointments for current doctor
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

// Mark appointment as completed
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

// Cancel an appointment
const appointmentCancel = async (req, res) => {
  try {
    const { docId } = req.user;
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    if (appointmentData && appointmentData.docId.toString() === docId) {
      await appointmentModel.findByIdAndUpdate(appointmentId, {
        cancelled: true,
      });

      // Release doctor's booked slot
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

// Get dashboard statistics and metrics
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

// Get doctor's profile data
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

// Request doctor profile update (Admin approval required)
const updateDoctorProfile = async (req, res) => {
  try {
    const { docId } = req.user;
    
    // 'available' updates instantly, everything else goes to Admin queue
    // 'reason' is for admin context only and not stored on doctor model
    const { available, reason, ...otherFields } = req.body;

    const imageFile = req.file;

    // 1. If available is provided, instantly update it
    if (available !== undefined) {
      // It might be a string "true" or "false" from FormData
      const isAvailable = available === "true" || available === true;
      await doctorModel.findByIdAndUpdate(docId, { available: isAvailable });
    }

    // Normalize phone number to start with +91
    if (otherFields.phone) {
      if (!otherFields.phone.startsWith('+91')) {
        otherFields.phone = `+91${otherFields.phone}`;
      }
    }

    // Construct address object directly from separate string fields
    if (otherFields.address_line1 !== undefined || otherFields.address_line2 !== undefined) {
      otherFields.address = {
        line1: otherFields.address_line1 || "",
        line2: otherFields.address_line2 || ""
      };
      // Clean up the temporary fields so they don't pollute the database
      delete otherFields.address_line1;
      delete otherFields.address_line2;
    }

    // Parse fees if it is a string
    if (otherFields.fees) {
      otherFields.fees = Number(otherFields.fees);
    }

    // Process image if provided
    if (imageFile) {
      const imageUpload = await cloudinary.uploader.upload(imageFile.path, {
        resource_type: "image",
      });
      otherFields.image = imageUpload.secure_url;
    }

    // 2. If there are other fields requested to be changed
    if (Object.keys(otherFields).length > 0) {
      const doctor = await doctorModel.findById(docId);

      // Map fields for email notification table
      const fieldMapping = {
        name: "Name",
        email: "Email",
        phone: "Phone",
        speciality: "Speciality",
        degree: "Degree",
        experience: "Experience",
        about: "About",
        fees: "Consultation Fee",
        address: "Address",
        image: "Profile Image"
      };

      const comparisonData = [];
      for (const key in otherFields) {
        let oldValue = doctor[key];
        let newValue = otherFields[key];

        if (key === 'address') {
          oldValue = `${doctor.address.line1}${doctor.address.line2 ? ', ' + doctor.address.line2 : ''}`;
          newValue = `${otherFields.address.line1}${otherFields.address.line2 ? ', ' + otherFields.address.line2 : ''}`;
        } else if (key === 'fees') {
          oldValue = `₹${doctor.fees}`;
          newValue = `₹${otherFields.fees}`;
        }

        comparisonData.push({
          field: fieldMapping[key] || key,
          old: oldValue,
          new: newValue
        });
      }

      // Update existing pending request or create a new one
      const existingRequest = await doctorUpdateModel.findOne({ docId, status: "pending" });
      
      if (existingRequest) {
        // Merge with existing pending request
        existingRequest.updateData = { ...existingRequest.updateData, ...otherFields };
        existingRequest.reason = reason; // Update reason if provided
        existingRequest.date = Date.now();
        await existingRequest.save();
      } else {
        // Create a new request
        await doctorUpdateModel.create({
          docId,
          updateData: otherFields,
          reason: reason,
          status: "pending",
          date: Date.now()
        });
      }

      // Send Request Email to Doctor
      await sendEmailSafe(() =>
        sendDoctorProfileUpdateRequestEmail({
          userName: doctor.name,
          userEmail: doctor.email,
          comparisonData,
          reason
        })
      );

      return res.status(200).json({
        success: true,
        message: "Profile update request sent to Admin for approval.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Availability Updated.",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Send OTP for password reset
const sendResetOtpDoctor = async (req, res) => {
  try {
    const { email } = req.body; // 'email' field is used for both email and phone from frontend state

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email or mobile number is required." });
    }

    const isEmailInput = validator.isEmail(email);
    
    // Unified search: find by email, raw phone, or phone with +91
    const doctor = await doctorModel.findOne({
      $or: [
        { email },
        { phone: email },
        { phone: `+91${email}` }
      ]
    });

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

// Verify reset OTP and return token
const verifyResetOtpDoctor = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email/Mobile and OTP are required." });
    }

    // Search by email or phone (handles +91 prefix)
    const doctor = await doctorModel.findOne({
      $or: [
        { email },
        { phone: email },
        { phone: `+91${email}` }
      ]
    });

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

    // Clear OTP after successful verification
    await doctorModel.findByIdAndUpdate(doctor._id, {
      resetOtp: "",
      resetOtpExpiry: 0,
    });

    res.status(200).json({ success: true, resetToken });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Reset password using verified token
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

// Request OTP to change email or phone number
const updateDoctorIdentifierRequest = async (req, res) => {
  try {
    const { docId } = req.body;
    const { newIdentifier } = req.body;

    if (!newIdentifier) {
      return res.status(400).json({ success: false, message: "New identifier is required." });
    }

    const isEmailInput = validator.isEmail(newIdentifier);
    const isPhoneInput = /^\d{10}$/.test(newIdentifier);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    // Unified check for existing doctor
    const existing = await doctorModel.findOne({
      $or: [
        { email: newIdentifier },
        { phone: newIdentifier },
        { phone: `+91${newIdentifier}` }
      ]
    });

    if (existing) {
      return res.status(400).json({ success: false, message: "This email or phone number is already in use by another doctor." });
    }

    let normalizedIdentifier = isEmailInput ? newIdentifier : `+91${newIdentifier}`;

    const doctor = await doctorModel.findById(docId);

    // Generate and send OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    // Clear old OTPs and store new verification code
    await otpModel.deleteMany({ identifier: normalizedIdentifier });
    await otpModel.create({ identifier: normalizedIdentifier, otp });

    if (isEmailInput) {
      await sendEmailSafe(() =>
        sendIdentifierUpdateOtpEmail({ userName: doctor.name, userEmail: normalizedIdentifier, otp })
      );
    } else {
      await sendOtpSms({ phone: normalizedIdentifier, otp });
    }

    res.status(200).json({ success: true, message: "OTP sent successfully to your new contact method." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Verify OTP for contact method change
const updateDoctorIdentifierVerify = async (req, res) => {
  try {
    const { newIdentifier, otp } = req.body;

    if (!newIdentifier || !otp) {
      return res.status(400).json({ success: false, message: "Identifier and OTP are required." });
    }

    const isEmailInput = validator.isEmail(newIdentifier);
    const normalizedIdentifier = isEmailInput ? newIdentifier : `+91${newIdentifier}`;

    const otpRecord = await otpModel.findOne({ identifier: normalizedIdentifier });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired or is invalid.",
      });
    }

    if (otpRecord.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP.",
      });
    }

    // Delete the OTP immediately to prevent reuse
    await otpModel.deleteOne({ _id: otpRecord._id });

    // Verification success allows frontend to update form state
    res.status(200).json({ success: true, message: "Verified successfully." });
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
  updateDoctorIdentifierRequest,
  updateDoctorIdentifierVerify,
};
