
import { useState } from "react";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  Sparkles,
  Utensils,
  ChefHat,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import "./NutritionChatbot.css";

// Structured meal cards
function MealCards({ meals }) {
  return (
    <div className="nutrition-meal-grid">
      {meals.map((meal, index) => (
        <div className="nutrition-meal-card" key={index}>
          <div className="nutrition-meal-card-header">
            <h3>
              <Utensils size={16} />
              {meal.name}
            </h3>

            <span className="nutrition-protein">
              {meal.protein}
            </span>
          </div>

          <div className="nutrition-meal-section">
            <h4>Ingredients</h4>

            <ul>
              {meal.ingredients.map((ingredient, i) => (
                <li key={i}>{ingredient}</li>
              ))}
            </ul>
          </div>

          <div className="nutrition-meal-section">
            <h4>
              <ChefHat size={15} />
              Preparation
            </h4>

            <p>{meal.preparation}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function NutritionChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      type: "text",
      text: "Hi! Welcome to OneDiet Nutrition Assistant. 🥗\n\nI can help you with calories, protein, healthy foods and nutrition questions.\n\nWhat would you like to know?",
    },
  ]);

  const handleSend = async () => {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        text: userMessage,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/nutrition-chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: userMessage,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to get AI response."
        );
      }

      if (data.responseType === "meals") {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            type: "meals",
            intro: data.intro,
            meals: data.meals,
            closing: data.closing,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            type: "text",
            text: data.reply || "Sorry, I could not generate a response.",
          },
        ]);
      }
    } catch (error) {
      console.error("Chatbot Error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          type: "text",
          text: error.message || "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nutrition-chatbot">

      {/* Floating Button */}
      {!isOpen && (
        <button
          className="nutrition-chat-toggle"
          onClick={() => setIsOpen(true)}
          aria-label="Open nutrition assistant"
        >
          <MessageCircle size={25} />
          <span>Ask Nutrition AI</span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="nutrition-chat-window">

          {/* Header */}
          <div className="nutrition-chat-header">
            <div className="nutrition-chat-brand">
              <div className="nutrition-bot-icon">
                <Bot size={23} />
              </div>

              <div>
                <h3>OneDiet AI</h3>
                <p>
                  <span></span>
                  Nutrition Assistant
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              <X size={21} />
            </button>
          </div>

          {/* Welcome */}
          <div className="nutrition-chat-welcome">
            <Sparkles size={17} />
            <span>Your personal nutrition assistant</span>
          </div>

          {/* Messages */}
          <div className="nutrition-chat-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`nutrition-message ${
                  item.role === "user"
                    ? "user-message"
                    : "bot-message"
                }`}
              >
                {item.role === "assistant" && (
                  <div className="nutrition-message-icon">
                    <Bot size={17} />
                  </div>
                )}

                <div className="nutrition-message-text">

                  {item.role === "assistant" && item.type === "meals" ? (
                    <>
                      {item.intro && (
                        <p>{item.intro}</p>
                      )}

                      <MealCards meals={item.meals} />

                      {item.closing && (
                        <p>{item.closing}</p>
                      )}
                    </>
                  ) : item.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {item.text}
                    </ReactMarkdown>
                  ) : (
                    item.text
                  )}

                </div>

                {item.role === "user" && (
                  <div className="nutrition-message-icon user-icon">
                    <User size={17} />
                  </div>
                )}
              </div>
            ))}

            {/* Loading */}
            {loading && (
              <div className="nutrition-message bot-message">
                <div className="nutrition-message-icon">
                  <Bot size={17} />
                </div>

                <div className="nutrition-message-text">
                  Thinking... 🥗
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            className="nutrition-chat-input"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder="Ask about nutrition..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={!message.trim() || loading}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <div className="nutrition-chat-footer">
            AI responses can be inaccurate. Verify important health advice.
          </div>

        </div>
      )}
    </div>
  );
}

export default NutritionChatbot;
