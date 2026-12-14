import { NextResponse } from "next/server";
import {
  answerAssistantQuestion,
  type ChatMessageInput,
} from "@backend/application/aiAssistantService";
import { AppError, withApiHandler } from "@backend/infrastructure/http";
import { SlidingWindowRateLimiter } from "@backend/infrastructure/security";

const chatRateLimiter = new SlidingWindowRateLimiter(40, 60);

export const POST = withApiHandler(
  async (request) => {
    const body = await request.json();
    const message = String(body.message || "").trim();
    if (!message || message.length > 500) {
      throw new AppError(
        400,
        "Tin nhắn không hợp lệ",
        "Vui lòng nhập câu hỏi từ 1 đến 500 ký tự."
      );
    }

    const history: ChatMessageInput[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (m: unknown): m is ChatMessageInput =>
              Boolean(m) &&
              typeof m === "object" &&
              ((m as ChatMessageInput).role === "user" ||
                (m as ChatMessageInput).role === "assistant") &&
              typeof (m as ChatMessageInput).content === "string"
          )
          .slice(-8)
      : [];

    const result = await answerAssistantQuestion(message, history);
    return NextResponse.json(result);
  },
  { noStore: true, rateLimiter: chatRateLimiter, rateLimitScope: "ai_chat" }
);
