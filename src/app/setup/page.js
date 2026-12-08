
"use client";

import { useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { KeyRound, ShieldCheck, LoaderCircle } from "lucide-react";

export default function SetupPage() {
  const [username, setUsername] = useState("mother");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSetup(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!token.trim()) {
      setError("Please enter your enrollment token.");
      return;
    }

    setLoading(true);

    try {
      // Step 1: Ask the server for passkey registration options.
      const optionsResponse = await fetch("/api/auth/register/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          token: token.trim(),
        }),
      });

      const optionsData = await optionsResponse.json();

      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(
          optionsData.message || "Could not start passkey registration."
        );
      }

      // Step 2: Ask the browser/device to create a passkey.
      const registrationResponse = await startRegistration({
        optionsJSON: optionsData.options,
      });

      // Step 3: Send the new passkey response to the server for verification.
      const verifyResponse = await fetch("/api/auth/register/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          token: token.trim(),
          response: registrationResponse,
        }),
      });

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok || !verifyData.success) {
        throw new Error(
          verifyData.message || "Passkey registration failed."
        );
      }

      setToken("");
      setMessage(
        `Passkey successfully registered for ${username}.`
      );
    } catch (err) {
      console.error("Passkey setup error:", err);

      if (err.name === "NotAllowedError") {
        setError(
          "Passkey setup was cancelled or timed out. Please try again."
        );
      } else {
        setError(err.message || "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAF6] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-[#E5EAE2] bg-white p-7 shadow-sm">
        <div className="mb-6 flex justify-center">
          <div className="rounded-2xl bg-[#EAF3E5] p-4">
            <KeyRound size={30} className="text-[#087653]" />
          </div>
        </div>

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-semibold text-[#26352C]">
            Set up your passkey
          </h1>
          <p className="mt-2 text-sm text-[#7B857D]">
            Register your device to securely access FamExpense.
          </p>
        </div>

        <form onSubmit={handleSetup} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#26352C]">
              Select account
            </label>

            <select
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-[#E5EAE2] bg-white px-4 py-3 text-[#26352C] outline-none focus:border-[#087653]"
            >
              <option value="mother">Mother</option>
              <option value="father">Father</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#26352C]">
              Enrollment token
            </label>

            <input
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              disabled={loading}
              placeholder="Enter your private setup token"
              autoComplete="off"
              className="w-full rounded-xl border border-[#E5EAE2] px-4 py-3 text-[#26352C] outline-none focus:border-[#087653]"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-lg bg-[#EAF3E5] p-3 text-sm text-[#087653]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087653] px-4 py-3 font-medium text-white transition hover:bg-[#065F43] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Setting up passkey...
              </>
            ) : (
              <>
                <ShieldCheck size={18} />
                Register passkey
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#7B857D]">
          Your biometric information stays on your device.
          FamExpense stores the passkey&apos;s public key.
        </p>
      </div>
    </main>
  );
}
