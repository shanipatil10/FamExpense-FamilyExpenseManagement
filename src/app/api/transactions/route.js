
import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import connectDB from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import { getAuthenticatedUser } from "@/lib/auth";

export const runtime = "nodejs";

// GET: Father sees all transactions.
// Mother sees transactions entered by Mother.
export async function GET(request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    if (!["mother", "father"].includes(user.role)) {
      return NextResponse.json(
        { success: false, message: "Access denied." },
        { status: 403 }
      );
    }
// Rate limit transaction history requests
const blocked = await enforceRateLimit(request, [
  {
    namespace: "transactions-get",
    identifier: user.id,
    limit: 60,
    window: "1 m",
  },
]);

if (blocked) return blocked;
    await connectDB();

    const filter =
      user.role === "father"
        ? {}
        : { createdBy: "Mother" };

    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: transactions.length,
        transactions,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET transactions error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch transactions." },
      { status: 500 }
    );
  }
}

// POST: Only Mother can add transactions.
export async function POST(request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    if (user.role !== "mother") {
      return NextResponse.json(
        { success: false, message: "Only Mother can add expenses." },
        { status: 403 }
      );
    }

    if (request.headers.get("origin") !== process.env.WEBAUTHN_ORIGIN) {
      return NextResponse.json(
        { success: false, message: "Invalid request origin." },
        { status: 403 }
      );
    }
    // Rate limit expense creation
const blocked = await enforceRateLimit(request, [
  {
    namespace: "transactions-post",
    identifier: user.id,
    limit: 10,
    window: "1 m",
  },
]);

if (blocked) return blocked;

    const body = await request.json();

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const amount = Number(body.amount);
    const method = body.method;

    if (!title || title.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid expense title (max 100 characters).",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: "Enter a valid amount." },
        { status: 400 }
      );
    }

    if (!["Cash", "UPI"].includes(method)) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment method must be Cash or UPI.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const transaction = await Transaction.create({
      title,
      amount,
      method,
      createdBy: user.displayName,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Transaction added successfully.",
        transaction,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST transaction error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to add transaction." },
      { status: 500 }
    );
  }
}
