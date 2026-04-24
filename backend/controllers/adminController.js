import validator from "validator";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import doctorUpdateModel from "../models/doctorUpdateModel.js";
import { 
  sendCancellationEmail, 
  sendDoctorProfileUpdateApprovedEmail, 
  sendDoctorProfileUpdateRejectedEmail 
} from "../config/emailService.js";

// Safely send emails without blocking execution
const sendEmailSafe = async (fn) => {
  if (process.env.EMAIL_ENABLED !== "true") return;
  try {
    await fn();
  } catch (err) {
    console.error("Email sending failed:", err.message);
  }
};

// Add a new doctor account
const addDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      speciality,
      degree,
      experience,
      about,
      fees,
      address,
    } = req.body;
    const imageFile = req.file;

    // Validate required input fields
    if (
      !name ||
      !email ||
      !password ||
      !speciality ||
      !degree ||
      !experience ||
      !about ||
      !fees ||
      !address ||
      !imageFile
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Please fill all fields" });
    }

    // Validate email and phone formats
    if (!validator.isEmail(email)) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter a valid email!" });
    }

    // Validate Indian 10-digit phone format
    if (phone && !/^\+91\d{10}$/.test(phone) && !/^\d{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number!",
      });
    }

    // Validate minimum password length
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long!",
      });
    }

    // Securely hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Upload profile image to Cloudinary
    const imageUpload = await cloudinary.uploader.upload(imageFile.path, {
      resource_type: "image",
    });
    const imageUrl = imageUpload.secure_url;

    // Normalize phone number to +91 format
    let normalizedPhone = "";
    if (phone) {
      const digits = phone.replace(/\D/g, "").slice(-10);
      normalizedPhone = `+91${digits}`;
    }

    // Assemble doctor data object
    const doctorData = {
      name,
      email,
      phone: normalizedPhone,
      password: hashedPassword,
      speciality,
      degree,
      experience,
      about,
      fees,
      address: JSON.parse(address),
      image: imageUrl,
      date: Date.now(),
    };

    const newDoctor = new doctorModel(doctorData);
    await newDoctor.save();

    res.status(201).json({
      success: true,
      message: "Doctor added successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Admin login authentication
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate credentials presence
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter email and password!" });
    }

    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign(email + password, process.env.JWT_SECRET);
      return res.status(200).json({
        success: true,
        token,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get list of all doctors (excluding passwords)
const getAllDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel
      .find({})
      .select("-password")
      .sort({ date: -1 });
    res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all appointments across the system
const appointmentsAdmin = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({});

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

// Cancel an appointment manually
const appointmentCancelAdmin = async (req, res) => {
  try {
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);
    if (!appointmentData) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    // Update status to cancelled
    await appointmentModel.findByIdAndUpdate(appointmentId, {
      cancelled: true,
    });

    // Free up doctor's booked slot
    const { docId, slotDate, slotTime } = appointmentData;
    const doctorData = await doctorModel.findById(docId).select("-password");
    if (doctorData) {
      let slots_booked = doctorData.slots_booked;
      if (slots_booked[slotDate]) {
        slots_booked[slotDate] = slots_booked[slotDate].filter(
          (time) => time !== slotTime
        );

        await doctorModel.findByIdAndUpdate(docId, { slots_booked });
      }
    }

    // ✅ Admin cancellation email to user
    const userData = await userModel.findById(appointmentData.userId).select("-password");
    if (userData && userData.email) {
      await sendEmailSafe(() =>
        sendCancellationEmail({
          userName: userData.name,
          userEmail: userData.email,
          docName: doctorData ? doctorData.name : "Doctor",
          speciality: doctorData ? doctorData.speciality : "",
          slotDate: appointmentData.slotDate,
          slotTime: appointmentData.slotTime,
          fees: appointmentData.amount,
          paymentDone: appointmentData.payment,
        })
      );
    }

    res.status(200).json({
      success: true,
      message: "Appointment cancelled.",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get admin dashboard statistics and latest activities
const adminDashboard = async (req, res) => {
  try {
    const doctors = await doctorModel.find({});
    const users = await userModel.find({});
    const appointments = await appointmentModel.find({});

    const dashData = {
      doctors: doctors.length,
      patients: users.length,
      appointments: appointments.length,
      latestAppointments: appointments.reverse(),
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

// Get all pending doctor profile update requests
const getDoctorUpdateRequests = async (req, res) => {
  try {
    const requests = await doctorUpdateModel.find({ status: "pending" }).populate({
      path: "docId",
      select: "name image speciality degree",
    });

    res.status(200).json({
      success: true,
      requests,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Approve a doctor's profile update request
const approveDoctorUpdate = async (req, res) => {
  try {
    const { requestId } = req.body;
    
    const request = await doctorUpdateModel.findById(requestId);
    if (!request || request.status !== "pending") {
      return res.status(404).json({ success: false, message: "Request not found or already processed." });
    }

    // Apply requested changes to doctor profile
    await doctorModel.findByIdAndUpdate(request.docId, request.updateData);
    
    // Update request status to approved
    request.status = "approved";
    await request.save();

    // Fetch doctor info for email
    const doctor = await doctorModel.findById(request.docId);

    // Notify doctor of approval via email
    await sendEmailSafe(() =>
      sendDoctorProfileUpdateApprovedEmail({
        userName: doctor.name,
        userEmail: doctor.email
      })
    );

    res.status(200).json({
      success: true,
      message: "Doctor profile updated successfully.",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Reject a doctor's profile update request
const rejectDoctorUpdate = async (req, res) => {
  try {
    const { requestId } = req.body;
    
    const request = await doctorUpdateModel.findById(requestId);
    if (!request || request.status !== "pending") {
      return res.status(404).json({ success: false, message: "Request not found or already processed." });
    }
    
    // Update request status to rejected
    request.status = "rejected";
    await request.save();

    // Fetch doctor info for email
    const doctor = await doctorModel.findById(request.docId);

    // Notify doctor of rejection via email
    await sendEmailSafe(() =>
      sendDoctorProfileUpdateRejectedEmail({
        userName: doctor.name,
        userEmail: doctor.email
      })
    );

    res.status(200).json({
      success: true,
      message: "Request rejected.",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export {
  addDoctor,
  loginAdmin,
  getAllDoctors,
  appointmentsAdmin,
  appointmentCancelAdmin,
  adminDashboard,
  getDoctorUpdateRequests,
  approveDoctorUpdate,
  rejectDoctorUpdate,
};
