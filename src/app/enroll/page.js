
"use client";

import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";

export default function EnrollPage() {
  const router = useRouter();

  const [username, setUsername] = useState("mother");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleEnrollment(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      // Step 1: Request registration options.
      const optionsResponse = await fetch(
        "/api/auth/register/options",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ username, token }),
        }
      );

      const optionsData = await optionsResponse.json();

      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(
          optionsData.message || "Could not start registration."
        );
      }

      // Step 2: Ask the phone/browser to create a passkey.
      const registrationResponse = await startRegistration({
        optionsJSON: optionsData.options,
      });

      // Step 3: Verify the new passkey on the server.
      const verifyResponse = await fetch(
        "/api/auth/register/verify",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username,
            token,
            response: registrationResponse,
          }),
        }
      );

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok || !verifyData.success) {
        throw new Error(
          verifyData.message || "Passkey registration failed."
        );
      }

      setSuccess(true);
      setMessage("Passkey registered successfully. You can now log in.");
      setToken("");
   } catch (error) {
  console.error("Passkey enrollment error:", {
    name: error.name,
    message: error.message,
    stack: error.stack,
  });

  setMessage(
    `${error.name || "Error"}: ${
      error.message || "Passkey registration failed."
    }`
  );
} finally {
  setLoading(false);
}
  }

  return (
    <main className="min-h-screen bg-[#f5f8f1] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-sm">
        <h1 className="text-2xl font-semibold text-[#244c35]">
          Set up FamExpense
        </h1>

        <p className="mt-2 text-sm text-gray-600">
          Register a passkey on this device to securely access your account.
        </p>

        <form onSubmit={handleEnrollment} className="mt-7 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Select account
            </label>

            <select
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-gray-300 bg-white p-3 text-gray-800 outline-none focus:border-[#477b55]"
            >
              <option value="mother">Mother</option>
              <option value="father">Father</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              One-time enrollment token
            </label>

            <input
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Enter your enrollment token"
              required
              minLength={20}
              maxLength={200}
              disabled={loading}
              autoComplete="off"
              className="w-full rounded-xl border border-gray-300 p-3 text-gray-800 outline-none focus:border-[#477b55]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || token.length < 20}
            className="w-full rounded-xl bg-[#477b55] px-4 py-3 font-medium text-white transition hover:bg-[#365f42] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Registering passkey..." : "Register passkey"}
          </button>
        </form>

        {message && (
          <p
            role="status"
            className={`mt-5 rounded-xl p-3 text-sm ${
              success
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message}
          </p>
        )}

        {success && (
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="mt-4 w-full rounded-xl border border-[#477b55] p-3 font-medium text-[#365f42]"
          >
            Go to login
          </button>
        )}
      </div>
    </main>
  );
}
