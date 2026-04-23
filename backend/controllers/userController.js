import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import otpModel from "../models/otpModel.js";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import appointmentModel from "../models/appointmentModel.js";
import {
  sendSignupEmail,
  sendLoginEmail,
  sendAppointmentEmail,
  sendCancellationEmail,
  sendPaymentEmail,
  sendOtpEmail,
  sendSignupOtpEmail,
  sendIdentifierUpdateOtpEmail,
} from "../config/emailService.js";
import { sendOtpSms } from "../config/smsService.js";

const MAX_USERS = 100;

// ── helper: send emails safely without breaking main flow ────────
const sendEmailSafe = async (fn) => {
  if (process.env.EMAIL_ENABLED !== "true") return;
  try {
    await fn();
  } catch (err) {
    console.error("Email sending failed:", err.message);
  }
};

// API to send OTP for signup
const sendSignupOtp = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Name, password, and confirm password are required.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    if (!email && !phone) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least an email or mobile number.",
      });
    }

    if (email && !validator.isEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    let normalizedPhone = "";
    if (phone) {
      const digits = phone.replace(/\D/g, "").slice(-10);
      if (digits.length !== 10) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 10-digit mobile number.",
        });
      }
      normalizedPhone = `+91${digits}`;
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const userCount = await userModel.countDocuments();
    if (userCount >= MAX_USERS) {
      return res.status(403).json({
        success: false,
        message: `User limit of ${MAX_USERS} reached.`,
      });
    }

    if (email) {
      const existingEmail = await userModel.findOne({ email });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: "This email address is already in use.",
        });
      }
    }

    if (normalizedPhone) {
      const existingPhone = await userModel.findOne({ phone: normalizedPhone });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: "This mobile number is already in use.",
        });
      }
    }

    // Generate and send OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const identifier = email || normalizedPhone; // Use email if available, else phone

    // Save OTP to temp collection (clear any existing ones first to prevent stale OTP matching)
    await otpModel.deleteMany({ identifier });
    await otpModel.create({ identifier, otp });

    if (email) {
      await sendEmailSafe(() =>
        sendSignupOtpEmail({ userName: name, userEmail: email, otp })
      );
    }
    if (normalizedPhone) {
      await sendOtpSms({ phone: normalizedPhone, otp });
    }

    res.status(200).json({ success: true, message: "OTP sent successfully." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to register user (Step 2: Verify OTP and create account)
const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, otp } = req.body;

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: "OTP is required.",
      });
    }

    let normalizedPhone = "";
    if (phone) {
      const digits = phone.replace(/\D/g, "").slice(-10);
      normalizedPhone = `+91${digits}`;
    }

    const identifier = email || normalizedPhone;

    // Verify OTP
    const validOtp = await otpModel.findOne({ identifier, otp });
    if (!validOtp) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP.",
      });
    }

    // Double check email/phone existence just in case
    if (email) {
      const existingEmail = await userModel.findOne({ email });
      if (existingEmail) {
        return res.status(400).json({ success: false, message: "Email in use." });
      }
    }

    if (normalizedPhone) {
      const existingPhone = await userModel.findOne({ phone: normalizedPhone });
      if (existingPhone) {
        return res.status(400).json({ success: false, message: "Phone in use." });
      }
    }

    // Hash password & create user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userData = { name, password: hashedPassword };
    if (email) userData.email = email;
    if (normalizedPhone) userData.phone = normalizedPhone;

    const newUser = new userModel(userData);
    const user = await newUser.save();

    // Delete OTP record since it's used
    await otpModel.deleteOne({ _id: validOtp._id });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    // Send Welcome Email if email is available
    if (email) {
      await sendEmailSafe(() =>
        sendSignupEmail({ userName: name, userEmail: email })
      );
    }

    res.status(201).json({ success: true, token, message: "Account created successfully!" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API for user login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email/mobile number and password.",
      });
    }

    // determine if identifier is email or phone
    let user;
    const isEmailInput = validator.isEmail(email);
    const isPhoneInput = /^\d{10}$/.test(email);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    if (isEmailInput) {
      user = await userModel.findOne({ email });
    } else {
      // treat as phone — normalize to +91 format
      user = await userModel.findOne({ phone: `+91${email}` });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email or mobile number.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Wrong password.",
      });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    // ✅ Login email
    if (user.email) {
      await sendEmailSafe(() =>
        sendLoginEmail({ userName: user.name, userEmail: user.email }),
      );
    }

    res.status(200).json({ success: true, token });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to get user details
const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const userData = await userModel.findById(userId).select("-password");

    if (!userData) {
      return res.status(404).json({ success: false, message: "User not found. Auth Failed." });
    }

    res.status(200).json({ success: true, userData });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API for update user profile
const updateUserProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const { name, address, dob, gender } = req.body;
    const imgFile = req.file;

    if (!name || !address || !dob || !gender) {
      return res.status(404).json({
        success: false,
        message: "User data is missing.",
      });
    }

    const userData = {
      name,
      address: JSON.parse(address),
      dob,
      gender,
    };

    await userModel.findByIdAndUpdate(userId, userData);

    if (imgFile) {
      const imgUpload = await cloudinary.uploader.upload(imgFile.path, {
        resource_type: "image",
      });
      const imgURL = imgUpload.secure_url;
      await userModel.findByIdAndUpdate(userId, { image: imgURL });
    }

    res.status(200).json({ success: true, message: "User profile updated." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to request updating Email or Phone (Sends OTP)
const updateUserIdentifierRequest = async (req, res) => {
  try {
    const { userId } = req.user;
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

    let normalizedIdentifier = newIdentifier;
    if (isEmailInput) {
      const existing = await userModel.findOne({ email: newIdentifier });
      if (existing) {
        return res.status(400).json({ success: false, message: "This email is already in use." });
      }
    } else {
      normalizedIdentifier = `+91${newIdentifier}`;
      const existing = await userModel.findOne({ phone: normalizedIdentifier });
      if (existing) {
        return res.status(400).json({ success: false, message: "This phone number is already in use." });
      }
    }

    const user = await userModel.findById(userId);

    // Generate and send OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    // Save OTP to temp collection (clear any existing ones first)
    await otpModel.deleteMany({ identifier: normalizedIdentifier });
    await otpModel.create({ identifier: normalizedIdentifier, otp });

    if (isEmailInput) {
      await sendEmailSafe(() =>
        sendIdentifierUpdateOtpEmail({ userName: user.name, userEmail: normalizedIdentifier, otp })
      );
    } else {
      await sendOtpSms({ phone: normalizedIdentifier, otp });
    }

    res.status(200).json({ success: true, message: "OTP sent successfully to your new contact method." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to verify OTP and update Identifier
const updateUserIdentifierVerify = async (req, res) => {
  try {
    const { userId } = req.user;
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

    // Update the user
    if (isEmailInput) {
      await userModel.findByIdAndUpdate(userId, { email: normalizedIdentifier });
    } else {
      await userModel.findByIdAndUpdate(userId, { phone: normalizedIdentifier });
    }

    res.status(200).json({ success: true, message: "Account details updated successfully." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to book an appointment
const bookAppointment = async (req, res) => {
  try {
    const { userId } = req.user;
    const { docId, slotDate, slotTime } = req.body;

    const docData = await doctorModel.findById(docId).select("-password");

    if (!docData.available) {
      return res.status(404).json({
        success: false,
        message: "Doctor not available. Please choose another doctor.",
      });
    }

    let slots_booked = docData.slots_booked;

    // check slot availability
    if (slots_booked[slotDate]) {
      if (slots_booked[slotDate].includes(slotTime)) {
        return res.status(400).json({
          success: false,
          message: "This slot is already booked.",
        });
      } else {
        slots_booked[slotDate].push(slotTime);
      }
    } else {
      slots_booked[slotDate] = [];
      slots_booked[slotDate].push(slotTime);
    }

    const userData = await userModel.findById(userId).select("-password");

    delete docData.slots_booked;

    const appointmentData = {
      userId,
      docId,
      userData,
      docData,
      amount: docData.fees,
      slotTime,
      slotDate,
      date: Date.now(),
    };

    const newAppointment = new appointmentModel(appointmentData);
    await newAppointment.save();

    // ✅ Booking confirmation email
    await sendEmailSafe(() =>
      sendAppointmentEmail({
        userName: userData.name,
        userEmail: userData.email,
        docName: docData.name,
        speciality: docData.speciality,
        slotDate,
        slotTime,
        fees: docData.fees,
      }),
    );

    // save new slots data in docData
    await doctorModel.findByIdAndUpdate(docId, { slots_booked });

    res.status(200).json({
      success: true,
      message: "Appointment booked successfully.",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to get all appointments of a user
const listAppointment = async (req, res) => {
  try {
    const { userId } = req.user;
    const appointments = await appointmentModel.find({ userId });

    res.status(200).json({ success: true, appointments });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to cancel an appointment
const cancelAppointment = async (req, res) => {
  try {
    const { userId } = req.user;
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);
    if (!appointmentData) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    // verify appointment user
    if (appointmentData.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this appointment.",
      });
    }

    // cancel appointment
    await appointmentModel.findByIdAndUpdate(appointmentId, {
      cancelled: true,
    });

    // releasing doctor slot
    const { docId, slotDate, slotTime } = appointmentData;
    const doctorData = await doctorModel.findById(docId).select("-password");
    if (doctorData) {
      let slots_booked = doctorData.slots_booked;
      if (slots_booked[slotDate]) {
        slots_booked[slotDate] = slots_booked[slotDate].filter(
          (time) => time !== slotTime,
        );
        await doctorModel.findByIdAndUpdate(docId, { slots_booked });
      }
    }

    const userData = await userModel.findById(userId).select("-password");

    // ✅ Cancellation email — with refund note if payment was done
    await sendEmailSafe(() =>
      sendCancellationEmail({
        userName: userData.name,
        userEmail: userData.email,
        docName: appointmentData.docData.name,
        speciality: appointmentData.docData.speciality,
        slotDate,
        slotTime,
        fees: appointmentData.amount,
        paymentDone: appointmentData.payment, // true → refund note shown
      }),
    );

    res.status(200).json({ success: true, message: "Appointment cancelled." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to make payment of an appointment
const makePayment = async (req, res) => {
  try {
    const { userId } = req.user;
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    if (!appointmentData) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    if (appointmentData.cancelled) {
      return res.status(400).json({
        success: false,
        message: "Appointment cancelled.",
      });
    }

    if (appointmentData.payment) {
      return res.status(400).json({
        success: false,
        message: "Payment already completed.",
      });
    }

    // verify appointment user
    if (appointmentData.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to make payment for this appointment.",
      });
    }

    // Mark appointment as paid
    appointmentData.payment = true;
    await appointmentData.save();

    const userData = await userModel.findById(userId).select("-password");

    // ✅ Payment received email
    await sendEmailSafe(() =>
      sendPaymentEmail({
        userName: userData.name,
        userEmail: userData.email,
        docName: appointmentData.docData.name,
        speciality: appointmentData.docData.speciality,
        slotDate: appointmentData.slotDate,
        slotTime: appointmentData.slotTime,
        fees: appointmentData.amount,
      }),
    );

    res.status(200).json({ success: true, message: "Payment successful." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to send OTP for forgot password (user)
const sendResetOtpUser = async (req, res) => {
  try {
    const { email } = req.body; // 'email' field is used for both email and phone from frontend state

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email or mobile number is required." });
    }

    let user;
    const isEmailInput = validator.isEmail(email);
    const isPhoneInput = /^\d{10}$/.test(email);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    if (isEmailInput) {
      user = await userModel.findOne({ email });
    } else {
      user = await userModel.findOne({ phone: `+91${email}` });
    }

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "No account found with this email or mobile number." });
    }

    // generate 6 digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = Date.now() + 90 * 1000; // 90 seconds (1:30)

    await userModel.findByIdAndUpdate(user._id, {
      resetOtp: otp,
      resetOtpExpiry: expiry,
    });

    if (isEmailInput && user.email) {
      await sendEmailSafe(() =>
        sendOtpEmail({ userName: user.name, userEmail: user.email, otp }),
      );
    } else if (!isEmailInput && user.phone) {
      await sendOtpSms({ phone: user.phone, otp });
    }

    res.status(200).json({ success: true, message: "OTP sent successfully." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to verify OTP and return resetToken (user)
const verifyResetOtpUser = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email/Mobile and OTP are required." });
    }

    let user;
    const isEmailInput = validator.isEmail(email);
    const isPhoneInput = /^\d{10}$/.test(email);

    if (!isEmailInput && !isPhoneInput) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address or exactly 10-digit mobile number.",
      });
    }

    if (isEmailInput) {
      user = await userModel.findOne({ email });
    } else {
      user = await userModel.findOne({ phone: `+91${email}` });
    }

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "No account found with this email or mobile number." });
    }

    if (user.resetOtp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP." });
    }

    if (Date.now() > user.resetOtpExpiry) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // ✅ OTP correct — generate short-lived reset token
    const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "10m",
    });

    // delete OTP immediately — one time use only
    await userModel.findByIdAndUpdate(user._id, {
      resetOtp: "",
      resetOtpExpiry: 0,
    });

    res.status(200).json({ success: true, resetToken });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// API to reset password using resetToken (user)
const resetPasswordUser = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required." });
    }

    // verify reset token
    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Reset session expired. Please start again.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await userModel.findByIdAndUpdate(decoded.id, { password: hashedPassword });

    res
      .status(200)
      .json({ success: true, message: "Password reset successfully." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  bookAppointment,
  listAppointment,
  cancelAppointment,
  makePayment,
  sendResetOtpUser,
  verifyResetOtpUser,
  resetPasswordUser,
  sendSignupOtp,
  updateUserIdentifierRequest,
  updateUserIdentifierVerify,
};
