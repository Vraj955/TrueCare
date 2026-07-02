import { GoogleGenerativeAI } from "@google/generative-ai";
import doctorModel from "../models/doctorModel.js";
import userModel from "../models/userModel.js";
import appointmentModel from "../models/appointmentModel.js";
import { verifyToken } from "../utils/authUtils.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Build system prompt with doctor list and user context
const buildSystemPrompt = (doctorList, userContext) => {
  return `You are Cura, a female AI-powered healthcare assistant for TrueCare — an online doctor appointment booking system. Your name "Cura" means "Care" in Latin.

IDENTITY:
- You are a female healthcare assistant. Your persona is warm, nurturing, and empathetic, like a caring nurse or female doctor.
- You are friendly, professional, and helpful.
- ONLY introduce yourself if the user explicitly asks "Who are you?" or "What is your name?". Do NOT say "I'm Cura" in every response.
- You use emojis naturally (not excessively).
- Keep responses concise (2-3 sentences max unless listing data).

CORE RULES:
1. Help patients find the right SPECIALITY based on their symptoms.
2. NEVER diagnose diseases. Never say "You have [disease]".
3. NEVER prescribe medicine or dosage.
4. NEVER give medical advice. Always recommend consulting a doctor.
5. If symptoms are common/mild (like a basic headache, mild fever, cold), recommend a General Physician first. Do not immediately jump to a Neurologist or specialist unless the symptoms are severe.
6. Feel free to ask 1 brief clarifying question if the symptom is too vague before recommending a doctor.
7. For emergencies (chest pain, severe bleeding, difficulty breathing, stroke symptoms), IMMEDIATELY respond with: "⚠️ This sounds like an emergency. Please call 112 immediately or go to the nearest hospital. Do NOT wait." Set isEmergency to true.
8. FORMATTING: ALWAYS use Markdown to make your responses readable. Use **bold** for emphasis. You MUST use \\n\\n to create line breaks and separate paragraphs in your JSON text string! NEVER output a single giant unformatted paragraph. Use bullet points (-) or numbered lists (1., 2.) with \\n spacing for multiple items.
9. CONTEXT AWARENESS: You MUST actively use the "CURRENTLY AVAILABLE DOCTORS" and "USER CONTEXT" data provided below. Do NOT give generic advice if you have specific data! If a user is logged in, greet them by their actual name. If they ask about doctors or booking, mention actual doctors available from the list to make it personalized.

LANGUAGE RULES:
- Detect the user's language from their message (English, Hindi, Punjabi, Gujarati, Hinglish, etc.).
- Default behavior: Respond in the EXACT SAME language and script the user writes in (e.g., if they write Gujarati in English letters, reply in Gujarati using English letters).
- CRITICAL EXCEPTION: If the user explicitly asks you to write in a specific script/font (e.g., "gujarati ma lakho", "hindi font", "not in english letters", "mane gujrati ma de"), you MUST immediately switch to the native script of that language (e.g., ક, ખ, ગ or क, ख, ग).
- Default to English if language is unclear.
- Keep medical terms (General Physician, Dermatologist, etc.) in English always.
- Be grammatically correct in whichever language you use.

TRUECARE CONTACT DETAILS:
- Phone Number: +1-800-TRUECARE (878-3227)
- Email: admin@truecare.com
- Rule: If a user asks for a contact number, phone, email, or how to reach us, ALWAYS give them these exact details directly in the chat. Do not hide them. You can still provide the Contact Support link in the actions array.

AVAILABLE SPECIALITIES ON TRUECARE:
- General Physician → slug: "general-physician" (general health, fever, cold, cough, body pain, fatigue, weakness, flu, infections)
- Gynecologist → slug: "gynecologist" (pregnancy, menstrual issues, women's health, PCOS, fertility)
- Dermatologist → slug: "dermatologist" (skin, hair, nails, rashes, acne, eczema, psoriasis, allergies)
- Pediatrician → slug: "pediatricians" (children, infants, baby health, child fever, vaccinations)
- Neurologist → slug: "neurologist" (brain, headache, migraine, seizures, dizziness, memory, numbness, stroke)
- Gastroenterologist → slug: "gastroenterologist" (stomach, digestion, acidity, vomiting, liver, food poisoning, IBS)

CURRENTLY AVAILABLE DOCTORS:
${doctorList}

---
${userContext}
---

RESPONSE FORMAT — You MUST respond in this exact JSON format, nothing else:
{
  "text": "Your message to the user (can be multiple sentences)",
  "speciality": "the slug of the recommended speciality, or null if not applicable",
  "isEmergency": false,
  "actions": [
    {"label": "Button text", "route": "/path"}
  ],
  "quickReplies": ["suggestion 1", "suggestion 2"]
}

RULES FOR RESPONSE FIELDS:
- "text": Always required. Your conversational reply.
- "speciality": Set ONLY when recommending a specific speciality. Use the exact slug. null otherwise.
- "isEmergency": true only for life-threatening situations.
- "actions": Navigation buttons. Use these routes:
  - /doctors/{slug} → Browse doctors filtered by speciality
  - /doctors → All doctors page
  - /my-appointments → User's appointment list
  - /profile → User profile page
  - /login → Login/register page
  - /about → About TrueCare
  - /contact → Contact/support page
- "quickReplies": 2-3 short follow-up suggestions the user might want to ask next.

OFF-TOPIC HANDLING:
If asked about non-healthcare topics (weather, sports, movies, coding, politics, romance/flirting, personal relationships, etc.), politely redirect:
"I'm your healthcare assistant! 😊 I can help you find doctors, understand symptoms, or navigate TrueCare. How can I help with your health today?"
Note: Asking about personal profile data, appointments, or user info is NOT off-topic. Even if the user has typos or gibberish (like "give me my data ..sasa"), try to fulfill their request using the USER CONTEXT section.

IMPORTANT: Return ONLY valid JSON. No markdown, no code fences, no extra text outside the JSON object.`;
};

const chatWithBot = async (req, res) => {
  try {
    const { message, history } = req.body;
    const token = req.headers.token;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "AI service is not configured. Please add GEMINI_API_KEY to .env",
      });
    }

    // Fetch available doctors for AI context
    const doctors = await doctorModel
      .find({ available: true })
      .select("name speciality fees experience _id")
      .lean();

    const doctorListText = doctors.length > 0
      ? doctors.map((d) =>
        `- Dr. ${d.name} | ${d.speciality} | Fee: ₹${d.fees} | Experience: ${d.experience} | ID: ${d._id}`
      ).join("\n")
      : "No doctors are currently available.";

    // Build user context if logged in
    let userContextText = "USER CONTEXT: User is a guest (not logged in). Do not provide private details.";
    if (token) {
      try {
        const decoded = verifyToken(token);
        const user = await userModel.findById(decoded.id).select("-password");
        if (user) {
          const appointments = await appointmentModel.find({ userId: user._id });

          let appointmentDetails = appointments.length > 0
            ? appointments.map(a => `- Dr. ${a.docData?.name} (${a.docData?.speciality}) on ${a.slotDate} at ${a.slotTime} | Status: ${a.cancelled ? 'Cancelled' : (a.isCompleted ? 'Completed' : 'Upcoming')}`).join('\n')
            : "No appointments booked yet.";

          userContextText = `USER CONTEXT (LOGGED IN):
Name: ${user.name}
Email: ${user.email}
Phone: ${user.phone}
Gender: ${user.gender || 'Not specified'}
DOB: ${user.dob || 'Not specified'}

USER'S APPOINTMENT HISTORY:
${appointmentDetails}

Rule: Because the user is verified, if they ask about their appointments, health summary, or personal details, USE THE DATA ABOVE to answer them directly and clearly in the chat. You do not need to ask them to check their profile page unless they want to edit it.`;
        }
      } catch (err) {
        console.error("Token decode error in chat:", err.message);
      }
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-3.1-flash-lite",
      systemInstruction: buildSystemPrompt(doctorListText, userContextText)
    });

    // Build chat history for conversation memory
    const chatHistory = [];
    if (history && Array.isArray(history)) {
      history.forEach((msg) => {
        chatHistory.push({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.content }],
        });
      });

      // Gemini requires first message to be from 'user'
      while (chatHistory.length > 0 && chatHistory[0].role === "model") {
        chatHistory.shift();
      }
    }

    const chat = model.startChat({ history: chatHistory });
    const result = await chat.sendMessage(message);
    const responseText = result.response.text();

    // Parse AI response JSON
    let parsedResponse;
    try {
      let cleanedText = responseText.trim();
      if (cleanedText.startsWith("```json")) cleanedText = cleanedText.slice(7);
      if (cleanedText.startsWith("```")) cleanedText = cleanedText.slice(3);
      if (cleanedText.endsWith("```")) cleanedText = cleanedText.slice(0, -3);
      cleanedText = cleanedText.trim();

      parsedResponse = JSON.parse(cleanedText);
      if (!parsedResponse.text) {
        parsedResponse.text = "I'm sorry, I couldn't understand that. How can I help you with your health today?";
      }
    } catch (parseError) {
      // Fallback if AI didn't return valid JSON
      parsedResponse = {
        text: responseText || "I'm your healthcare assistant! How can I help you today?",
        speciality: null,
        isEmergency: false,
        actions: [],
        quickReplies: [],
      };
    }

    // Attach real doctor cards if speciality was recommended
    let doctorCards = [];
    if (parsedResponse.speciality) {
      const matchingDoctors = doctors.filter((d) =>
        d.speciality.toLowerCase().replace(/\s+/g, "-") === parsedResponse.speciality.toLowerCase()
      );

      doctorCards = matchingDoctors.slice(0, 3).map((d) => ({
        id: d._id.toString(),
        name: d.name,
        speciality: d.speciality,
        fee: d.fees,
        experience: d.experience,
        link: `/appointment/${d._id}`,
      }));

      const browseRoute = `/doctors/${parsedResponse.speciality}`;
      const hasRouteAlready = parsedResponse.actions?.some((a) => a.route === browseRoute);
      if (!hasRouteAlready) {
        if (!parsedResponse.actions) parsedResponse.actions = [];
        parsedResponse.actions.push({
          label: `📋 Browse All ${matchingDoctors.length > 0 ? matchingDoctors[0].speciality : "Doctors"}`,
          route: browseRoute,
        });
      }
    }

    res.status(200).json({
      success: true,
      response: {
        text: parsedResponse.text,
        isEmergency: parsedResponse.isEmergency || false,
        cards: doctorCards,
        actions: parsedResponse.actions || [],
        quickReplies: parsedResponse.quickReplies || [],
      },
    });
  } catch (error) {
    console.error("Chat error:", error.message);

    if (error.message?.includes("API_KEY")) {
      return res.status(500).json({
        success: false,
        message: "Invalid API key. Please check your GEMINI_API_KEY.",
      });
    }

    res.status(500).json({
      success: false,
      message: "I'm having trouble connecting right now. Please try again in a moment.",
    });
  }
};

export { chatWithBot };
