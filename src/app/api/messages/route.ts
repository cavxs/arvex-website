import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const MESSAGES_FILE = path.join(process.cwd(), "src", "data", "messages.json");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "arvex2026";

interface MessageItem {
  id: string;
  text: string;
  email?: string;
  sender: string;
  timestamp: string;
  read: boolean;
}

function getStoredMessages(): MessageItem[] {
  try {
    if (fs.existsSync(MESSAGES_FILE)) {
      const data = fs.readFileSync(MESSAGES_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading messages file:", err);
  }
  return [];
}

function saveMessages(messages: MessageItem[]) {
  try {
    const dir = path.dirname(MESSAGES_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing messages file:", err);
  }
}

// POST /api/messages - Store a new incoming visitor message
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text, email } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { success: false, error: "Message text is required" },
        { status: 400 },
      );
    }

    // Auto-detect email in text if not explicitly provided
    let extractedEmail = email;
    if (!extractedEmail) {
      const match = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
      if (match) {
        extractedEmail = match[0];
      }
    }

    const newMessage: MessageItem = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      text: text.trim(),
      email: extractedEmail ? extractedEmail.trim() : undefined,
      sender: "user",
      timestamp: new Date().toISOString(),
      read: false,
    };

    const messages = getStoredMessages();
    messages.unshift(newMessage); // Prepend to top
    saveMessages(messages);

    return NextResponse.json({ success: true, message: newMessage });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 },
    );
  }
}

// GET /api/messages - Fetch all stored messages (Protected by password)
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const password = searchParams.get("password");

    if (password !== ADMIN_PASSWORD) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid password" },
        { status: 401 },
      );
    }

    const messages = getStoredMessages();
    return NextResponse.json({ success: true, messages });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 },
    );
  }
}

// DELETE /api/messages - Delete a message by ID (Protected by password)
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const password = searchParams.get("password");

    if (password !== ADMIN_PASSWORD) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Invalid password" },
        { status: 401 },
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Message ID is required" },
        { status: 400 },
      );
    }

    let messages = getStoredMessages();
    messages = messages.filter((m) => m.id !== id);
    saveMessages(messages);

    return NextResponse.json({ success: true, remaining: messages.length });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error" },
      { status: 500 },
    );
  }
}
