import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const ChatMessage = ({ index, message, onQuickReply, onEdit }) => {
  const navigate = useNavigate();
  const isUser = message.role === "user";

  return (
    <div className={`flex w-full mb-4 group ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`relative max-w-[85%] flex ${isUser ? "items-center gap-2 flex-row-reverse" : "flex-col"}`}>
        
        {/* Message Bubble */}
        <div
          className={`px-4 py-3 text-sm leading-relaxed shadow-sm ${
            isUser
              ? "bg-[#0E5A4F] text-white rounded-2xl rounded-br-sm"
              : message.isEmergency
                ? "bg-red-50 border border-red-200 text-red-800 rounded-2xl rounded-bl-sm"
                : "bg-[#F5F1E8] text-[#1A2B4C] rounded-2xl rounded-bl-sm"
          }`}
        >
          {/* Bot label */}
          {!isUser && (
            <p className="text-[10px] font-bold text-[#0E5A4F] uppercase tracking-wider mb-1">
              Cura
            </p>
          )}
          <div className="whitespace-pre-wrap">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                ul: ({ node, ...props }) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                ol: ({ node, ...props }) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                li: ({ node, ...props }) => <li className="pl-1" {...props} />,
                strong: ({ node, ...props }) => <strong className="font-semibold" {...props} />,
              }}
            >
              {message.text}
            </ReactMarkdown>
          </div>
        </div>

        {/* Edit Button for User Messages (shows on hover) */}
        {isUser && (
          <button
            onClick={() => onEdit(index, message.text)}
            title="Edit prompt"
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-[#475467] hover:text-[#0E5A4F] hover:bg-[#F5F1E8] rounded-full shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
            </svg>
          </button>
        )}

      {/* Doctor Cards Container */}
        {!isUser && message.cards && message.cards.length > 0 && (
          <div className="mt-2 space-y-2">
            {message.cards.map((card) => (
              <div
                key={card.id}
                className="bg-white border border-[#E9E9E9] rounded-xl p-3 flex items-center gap-3 hover:border-[#C19A6B] transition-colors cursor-pointer"
                onClick={() => navigate(card.link)}
              >
                <div className="w-10 h-10 bg-[#E6F0ED] rounded-full flex items-center justify-center text-lg shrink-0">
                  🩺
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#1A2B4C] truncate">
                    Dr. {card.name}
                  </p>
                  <p className="text-xs text-[#475467]">
                    {card.speciality} • ₹{card.fee} • {card.experience}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(card.link);
                  }}
                  className="text-xs font-semibold text-[#0E5A4F] bg-[#0E5A4F]/10 px-3 py-1.5 rounded-lg hover:bg-[#0E5A4F]/20 transition-colors shrink-0"
                >
                  Book →
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons (Clickable Navigation Links) */}
        {!isUser && message.actions && message.actions.length > 0 && (
          <div className="mt-3">
            <p className="text-[10px] text-[#475467] font-semibold uppercase tracking-wider mb-1.5 ml-1">
              Go To:
            </p>
            <div className="flex flex-wrap gap-2">
              {message.actions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => navigate(action.route)}
                  className="text-xs font-semibold text-white bg-[#0E5A4F] px-4 py-2 rounded-lg shadow-sm hover:bg-[#0c4a3f] hover:shadow transition-all flex items-center gap-1.5"
                >
                  {action.label} ↗
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Reply Chips */}
        {!isUser && message.quickReplies && message.quickReplies.length > 0 && (
          <div className="mt-3 border-t border-[#E9E9E9] pt-2">
            <p className="text-[10px] text-[#475467] font-semibold uppercase tracking-wider mb-1.5 ml-1">
              You can ask:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {message.quickReplies.map((reply, index) => (
                <button
                  key={index}
                  onClick={() => onQuickReply(reply)}
                  className="text-xs font-medium text-[#0E5A4F] bg-[#F5F1E8] px-3 py-1.5 rounded-full hover:bg-[#E6F0ED] transition-colors"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
