import { useState, useRef, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import ChatMessage from "./ChatMessage";

const ChatBot = () => {
  const { backendUrl, userData, token } = useContext(AppContext);
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [hasGreeted, setHasGreeted] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const chatRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Close chat when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (chatRef.current && !chatRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Reload chat automatically when authentication state or user changes
  useEffect(() => {
    if (hasGreeted) {
      setMessages([getInitialMessage(false)]);
    }
  }, [token, userData?.name]);

  const getInitialMessage = (isCleared = false) => {
    if (isCleared) {
      return {
        role: "bot",
        text: "How can I help you today?",
        actions: [],
        cards: [],
        quickReplies: [
          "🩺 Find a Doctor",
          "🤒 I have symptoms",
          "📅 My Appointments",
          "❓ How to book?",
        ],
      };
    }

    const greeting = token && userData?.name
      ? `Hi ${userData.name}! 👋 I'm Cura, your TrueCare assistant.\n\nI can help you in any language, but I'm most comfortable with English and Hindi. How can I help you today?`
      : "Hi! 👋 I'm Cura, your TrueCare assistant.\n\nI can help you in any language, but I'm most comfortable with English and Hindi. How can I help you find a doctor today?";

    return {
      role: "bot",
      text: greeting,
      actions: [],
      cards: [],
      quickReplies: [
        "🩺 Find a Doctor",
        "🤒 I have symptoms",
        "📅 My Appointments",
        "❓ How to book?",
      ],
    };
  };

  // Show welcome message when chat opens for the first time
  const handleOpen = () => {
    setIsOpen(true);
    if (!hasGreeted) {
      setMessages([getInitialMessage()]);
      setHasGreeted(true);
    }
  };

  // Clear chat history
  const clearChat = () => {
    setMessages([getInitialMessage(true)]);
  };

  // Send message to backend
  const sendMessage = async (text) => {
    const userMessage = text.trim();
    if (!userMessage || isLoading) return;

    // Add user message to chat
    const newMessages = [...messages, { role: "user", text: userMessage }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    abortControllerRef.current = new AbortController();

    try {
      // Build conversation history for context (last 10 messages)
      const history = newMessages.slice(-10).map((msg) => ({
        role: msg.role === "user" ? "user" : "model",
        content: msg.text,
      }));

      const { data } = await axios.post(
        backendUrl + "/api/chat",
        {
          message: userMessage,
          history: history.slice(0, -1), // Exclude the current message from history
        },
        {
          headers: { token: token ? token : "" },
          signal: abortControllerRef.current.signal,
        }
      );

      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.response.text,
            isEmergency: data.response.isEmergency,
            cards: data.response.cards,
            actions: data.response.actions,
            quickReplies: data.response.quickReplies,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.message || "Sorry, I couldn't process that. Please try again.",
            quickReplies: ["Try again"],
          },
        ]);
      }
    } catch (error) {
      if (axios.isCancel(error)) {
        console.log("Request canceled");
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: "I'm having trouble connecting right now. Please try again in a moment. 🔄",
            quickReplies: ["Try again"],
          },
        ]);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const stopResponse = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: "Generation stopped. ⏹️",
          quickReplies: ["Try again"],
        },
      ]);
    }
  };

  // Handle edit message
  const handleEditMessage = (index, text) => {
    setInput(text);
    // Remove the message and everything after it
    setMessages(messages.slice(0, index));
    if (inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  };

  // Handle quick reply click
  const handleQuickReply = (reply) => {
    // Send as a regular message
    sendMessage(reply);
  };

  // Handle Enter key
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div ref={chatRef} className="fixed bottom-6 right-6 z-[100]">
      {/* Chat Window */}
      {isOpen && (
        <div className="absolute bottom-16 right-0 w-[370px] max-h-[520px] bg-white rounded-2xl shadow-2xl border border-[#E9E9E9] flex flex-col overflow-hidden animate-[slideUp_0.3s_ease-out]">
          
          {/* Header */}
          <div className="bg-[#0E5A4F] px-5 py-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center text-lg">
                💚
              </div>
              <div>
                <p className="text-white font-bold text-sm">Cura</p>
                <p className="text-white/70 text-[10px]">TrueCare Health Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={clearChat}
                title="Clear Chat"
                className="text-white/80 hover:text-white text-[11px] font-medium transition-colors flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
                Clear
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-1 bg-[#FDFBF7] min-h-[280px] max-h-[340px]">
            {messages.map((msg, index) => (
              <ChatMessage
                key={index}
                index={index}
                message={msg}
                onQuickReply={handleQuickReply}
                onEdit={handleEditMessage}
              />
            ))}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex justify-start mb-3 pr-2">
                <div className="bg-[#F5F1E8] rounded-2xl rounded-bl-md px-4 py-3">
                  <p className="text-[10px] font-bold text-[#0E5A4F] uppercase tracking-wider mb-1">
                    Cura
                  </p>
                  <div className="flex gap-1.5 items-center h-4">
                    <span className="w-2 h-2 bg-[#0E5A4F]/40 rounded-full animate-bounce [animation-delay:0ms]"></span>
                    <span className="w-2 h-2 bg-[#0E5A4F]/40 rounded-full animate-bounce [animation-delay:150ms]"></span>
                    <span className="w-2 h-2 bg-[#0E5A4F]/40 rounded-full animate-bounce [animation-delay:300ms]"></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-[#E9E9E9] px-4 py-3 bg-white shrink-0">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Cura anything..."
                disabled={isLoading}
                className="flex-1 text-sm text-[#1A2B4C] bg-[#FDFBF7] border border-[#E9E9E9] rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#0E5A4F] focus:ring-1 focus:ring-[#0E5A4F]/20 placeholder:text-[#475467]/50 disabled:opacity-50 transition-colors"
              />
              {isLoading ? (
                <button
                  onClick={stopResponse}
                  className="w-10 h-10 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl flex items-center justify-center transition-colors shrink-0 border border-red-100"
                  title="Stop generating"
                >
                  <div className="w-3.5 h-3.5 bg-red-500 rounded-[3px]"></div>
                </button>
              ) : (
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim()}
                  className="w-10 h-10 bg-[#0E5A4F] hover:bg-[#0c4a3f] text-white rounded-xl flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  title="Send message"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                  </svg>
                </button>
              )}
            </div>
            <p className="text-[9px] text-[#475467]/50 text-center mt-2">
              Cura helps you find doctors — not diagnose. Always consult a professional.
            </p>
          </div>
        </div>
      )}

      {/* Floating Button Area */}
      <div className="relative group flex items-center justify-end">
        {/* Friendly Message Bubble (Only visible on hover when chat is closed) */}
        {!isOpen && (
          <div className="absolute right-[4.5rem] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap bg-white text-[#0E5A4F] text-sm font-bold px-4 py-2 rounded-2xl rounded-br-sm shadow-xl border border-[#E9E9E9]">
            Chat with Cura 💚
          </div>
        )}

        {/* Circular Button */}
        <button
          onClick={isOpen ? () => setIsOpen(false) : handleOpen}
          className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ${
            isOpen
              ? "bg-[#1A2B4C] hover:bg-[#0E5A4F] rotate-0"
              : "bg-[#0E5A4F] hover:bg-[#0c4a3f] animate-[pulse_3s_ease-in-out_infinite] group-hover:animate-none"
          }`}
        >
          {isOpen ? (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="white" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <span className="text-2xl mt-0.5">💚</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
