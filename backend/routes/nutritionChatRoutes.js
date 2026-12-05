
const express = require("express");
const Groq = require("groq-sdk");

const router = express.Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Detect meal and diet recommendation requests
function isMealRequest(message) {
  const mealKeywords =
    /\b(meal ideas?|recipes?|diet plan|meal plan|breakfast|lunch|dinner|snacks?|vegetarian meals?|food suggestions?|high[- ]protein (food|meal|diet)|suggest (some )?(foods|meals|dishes)|what should i eat|weekly diet)\b/i;

  return mealKeywords.test(message);
}

// Remove JSON code fences if AI adds them
function cleanJSON(text) {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

// Validate complete meal response
function validateMeals(data) {
  if (
    !data ||
    typeof data.intro !== "string" ||
    !Array.isArray(data.meals) ||
    data.meals.length === 0 ||
    typeof data.closing !== "string"
  ) {
    return false;
  }

  return data.meals.every((meal) =>
    meal &&
    typeof meal.name === "string" &&
    meal.name.trim() &&
    typeof meal.protein === "string" &&
    meal.protein.trim() &&
    Array.isArray(meal.ingredients) &&
    meal.ingredients.length > 0 &&
    meal.ingredients.every(
      (item) => typeof item === "string" && item.trim()
    ) &&
    typeof meal.preparation === "string" &&
    meal.preparation.trim()
  );
}

// AI Nutrition Chat
router.post("/", async (req, res) => {
  try {
    const { message } = req.body;

    // Validate message
    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long. Maximum 2000 characters allowed.",
      });
    }

    const userMessage = message.trim();
    const mealRequest = isMealRequest(userMessage);

    // Different prompts for meals and normal questions
    const systemPrompt = mealRequest
      ? `
        You are OneDiet Nutrition Assistant.

        The user wants meal, recipe, food or diet suggestions.

        Return ONLY valid JSON. Never use Markdown code fences.

        Follow this exact structure:

        {
          "intro": "Short introduction",
          "meals": [
            {
              "name": "Meal name",
              "protein": "Approx. 25g per serving",
              "ingredients": [
                "Ingredient 1",
                "Ingredient 2"
              ],
              "preparation": "Preparation instructions"
            }
          ],
          "closing": "Short helpful closing message"
        }

        IMPORTANT RULES:

        1. Provide exactly 5 complete meal suggestions.
        2. Every meal must contain all four fields.
        3. Ingredients must be an array of strings.
        4. Protein must be an approximate value per serving.
        5. Keep preparation instructions practical and clear.
        6. Respect vegetarian and other dietary preferences.
        7. Do not invent nutritional facts.
        8. Return valid, complete JSON only.
        9. Never stop in the middle of a meal.
        10. Do not include Markdown tables or extra text.

        Never diagnose medical conditions or prescribe medicines.
        For medical concerns, recommend a qualified healthcare professional.
      `
      : `
        You are OneDiet Nutrition Assistant.

        Help users with:
        - Calories and nutrition
        - Protein and healthy foods
        - Weight loss and weight gain
        - Balanced diet and hydration

        Give simple, friendly and practical answers.

        Use Markdown headings, bold text and bullet points when useful.

        Never diagnose medical conditions or prescribe medicines.
        For medical concerns, recommend a qualified healthcare professional.
        Do not invent nutritional facts.
      `;

    // Request AI response
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      model: "openai/gpt-oss-20b",
      max_tokens: 4000,
      temperature: 0.4,
    });

    const choice = completion.choices[0];
    const reply = choice?.message?.content || "";

    if (!reply.trim()) {
      throw new Error("Empty AI response.");
    }

    // Structured meal response
    if (mealRequest) {
      // Check whether AI stopped because of token limit
      if (choice.finish_reason === "length") {
        return res.status(502).json({
          success: false,
          message: "The meal response was incomplete. Please try again.",
        });
      }

      try {
        const mealData = JSON.parse(cleanJSON(reply));

        if (!validateMeals(mealData)) {
          return res.status(502).json({
            success: false,
            message: "The AI returned incomplete meal information. Please try again.",
          });
        }

        return res.json({
          success: true,
          responseType: "meals",
          intro: mealData.intro,
          meals: mealData.meals,
          closing: mealData.closing,
        });

      } catch (error) {
        console.error("Meal JSON Parsing Error:", error.message);

        return res.status(502).json({
          success: false,
          message: "Unable to format meal suggestions. Please try again.",
        });
      }
    }

    // Normal nutrition response
    return res.json({
      success: true,
      responseType: "text",
      reply,
    });

  } catch (error) {
    console.error("Nutrition Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate a response. Please try again.",
    });
  }
});

module.exports = router;
