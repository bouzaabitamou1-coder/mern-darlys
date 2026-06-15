import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/darlys",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  clientUrl: process.env.CLIENT_URL || "http://localhost:8080",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  lovableApiKey: process.env.LOVABLE_API_KEY || "",
  telegramApiKey: process.env.TELEGRAM_API_KEY || "",
  telegramChatId: process.env.TELEGRAM_CHAT_ID || "",
  conciergeAiUrl: process.env.CONCIERGE_AI_URL || "https://ai.gateway.lovable.dev/v1/chat/completions",
  conciergeAiKey: process.env.CONCIERGE_AI_KEY || process.env.LOVABLE_API_KEY || "",
};

export const DAR_LYS_TENANT_ID = "00000000-0000-0000-0000-00000000da75";
