import { config } from "../config.js";

export async function sendTelegramMessage(text: string) {
  console.log("[Telegram Debug] Attempting to send message...");
  console.log("[Telegram Debug] API Key present:", !!config.telegramApiKey);
  console.log("[Telegram Debug] Chat ID:", config.telegramChatId);
  console.log("[Telegram Debug] Message preview:", text.substring(0, 100) + "...");

  if (!config.telegramApiKey || !config.telegramChatId) {
    console.warn("[Telegram Error] Telegram API key or Chat ID not configured. Skipping notification.");
    return;
  }

  try {
    const url = `https://api.telegram.org/bot${config.telegramApiKey}/sendMessage`;
    console.log("[Telegram Debug] POST URL:", url.replace(config.telegramApiKey, "BOT_TOKEN_HIDDEN"));

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.telegramChatId,
        text,
        parse_mode: "HTML",
      }),
    });

    console.log("[Telegram Debug] Response status:", response.status, response.statusText);

    const responseBody = await response.text();
    console.log("[Telegram Debug] Response body:", responseBody);

    if (!response.ok) {
      console.error("[Telegram Error] Failed to send Telegram message:", responseBody);
      
      // Provide helpful error explanations
      if (response.status === 400) {
        console.error("[Telegram Error] Bad Request - Check if the chat ID is correct and the bot has permission to send messages to that chat.");
      } else if (response.status === 401) {
        console.error("[Telegram Error] Unauthorized - The bot token is invalid. Check TELEGRAM_API_KEY in .env.");
      } else if (response.status === 403) {
        console.error("[Telegram Error] Forbidden - The bot is not allowed to send messages to this chat. Make sure you have started a chat with the bot first.");
      }
    } else {
      console.log("[Telegram Success] Message sent successfully to chat ID:", config.telegramChatId);
    }
  } catch (err) {
    console.error("[Telegram Error] Exception sending Telegram message:", err);
  }
}
