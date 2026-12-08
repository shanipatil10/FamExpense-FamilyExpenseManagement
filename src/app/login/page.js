
"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication } from "@simplewebauthn/browser";
import { Fingerprint, LoaderCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("mother");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      // Get a fresh authentication challenge
      const optionsResponse = await fetch("/api/auth/login/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username }),
      });

      const optionsData = await optionsResponse.json();

      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(optionsData.message || "Could not start login.");
      }

      // Ask the device to verify the registered passkey
      const authenticationResponse = await startAuthentication({
        optionsJSON: optionsData.options,
      });

      // Send the passkey response to the server for verification
      const verifyResponse = await fetch("/api/auth/login/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          response: authenticationResponse,
        }),
      });

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok || !verifyData.success) {
        throw new Error(verifyData.message || "Passkey verification failed.");
      }

      // Redirect according to the verified server-side role
      if (verifyData.user.role === "father") {
        router.replace("/admin");
      } else if (verifyData.user.role === "mother") {
        router.replace("/");
      } else {
        throw new Error("Invalid account role.");
      }

      router.refresh();
    } catch (err) {
      console.error("Login error:", err);

      if (err.name === "NotAllowedError") {
        setError("Passkey request was cancelled or timed out. Try again.");
      } else {
        setError(err.message || "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAF6] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF3E5] text-[#087653]">
            <Image
              src="/logo.webp"
              alt="FamExpense logo"
              width={64}
              height={64}
              className="rounded-xl"
              priority
            />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#26352C]">
            FamExpense
          </h1>

          <p className="mt-2 text-sm text-[#7B857D]">
            Family expense management
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="rounded-3xl border border-[#E5EAE2] bg-white p-7 shadow-sm sm:p-9"
        >
          <h2 className="text-xl font-semibold text-[#26352C]">
            Welcome back
          </h2>

          <p className="mt-1 text-sm text-[#7B857D]">
            Select your account to continue.
          </p>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => setUsername("mother")}
              className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                username === "mother"
                  ? "border-[#087653] bg-[#EAF3E5] text-[#087653]"
                  : "border-[#E5EAE2] bg-white text-[#7B857D] hover:bg-[#F8FAF6]"
              }`}
            >
              Mother
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => setUsername("father")}
              className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                username === "father"
                  ? "border-[#087653] bg-[#EAF3E5] text-[#087653]"
                  : "border-[#E5EAE2] bg-white text-[#7B857D] hover:bg-[#F8FAF6]"
              }`}
            >
              Father
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-[#087653] px-5 py-4 font-semibold text-white transition hover:bg-[#065F43] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle className="animate-spin" size={20} />
                Verifying...
              </>
            ) : (
              <>
                <Fingerprint size={21} />
                Continue with Passkey
              </>
            )}
          </button>

          <p className="mt-5 text-center text-xs leading-5 text-[#7B857D]">
            Use the fingerprint, device PIN, or screen lock associated with
            your registered passkey.
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-[#7B857D]">
          Secure access for your family
        </p>
      </div>
    </main>
  );
}
