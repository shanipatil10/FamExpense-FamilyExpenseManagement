
"use client";
import Image from "next/image";
import LogoutButton from "@/components/LogoutButton";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  ReceiptText,
  Banknote,
  Smartphone,
  CalendarDays,
  ArrowUpRight,
  Leaf,
  Clock3,
  RefreshCw,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
// Format currency in Indian Rupees
const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

// Get a date key using Indian Standard Time
const getIndiaDateKey = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// Get a month key using Indian Standard Time
const getIndiaMonthKey = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}`;
};

export default function AdminPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // const [todayDate, setTodayDate] = useState("");

  // Fetch transactions from MongoDB through our API
  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/transactions", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || data.error || "Failed to load transactions."
        );
      }

      if (!Array.isArray(data.transactions)) {
        throw new Error("Invalid transaction data received from server.");
      }

      setTransactions(data.transactions);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Run once when the dashboard loads

// const fetchTransactions = useCallback(async (showLoader = true) => {
//   const controller = new AbortController();

//   const timeoutId = setTimeout(() => {
//     controller.abort();
//   }, 15000);

//   try {
//     if (showLoader) {
//       setLoading(true);
//     }

//     setError("");

//     const response = await fetch("/api/transactions", {
//       method: "GET",
//       cache: "no-store",
//       signal: controller.signal,
//     });

//     const data = await response.json();

//     if (!response.ok || !data.success) {
//       throw new Error(
//         data.message || data.error || "Failed to load transactions."
//       );
//     }

//     if (!Array.isArray(data.transactions)) {
//       throw new Error("Invalid transaction data received.");
//     }

//     setTransactions(data.transactions);
//   } catch (err) {
//     console.error("Dashboard fetch error:", err);

//     if (err.name === "AbortError") {
//       setError("Request timed out. Check your API and database connection.");
//     } else {
//       setError(err.message || "Something went wrong.");
//     }
//   } finally {
//     clearTimeout(timeoutId);
//     setLoading(false);
//   }
// }, []);

 useEffect(() => {
  const timer = setTimeout(() => {
    fetchTransactions(false);
  }, 0);

  return () => clearTimeout(timer);
}, [fetchTransactions]);

  const todayKey = getIndiaDateKey(new Date());
  const currentMonthKey = getIndiaMonthKey(new Date());

  // Calculate today's transactions
  const todayTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      if (!transaction.createdAt) return false;

      return getIndiaDateKey(new Date(transaction.createdAt)) === todayKey;
    });
  }, [transactions, todayKey]);

  // Today's total expense
  const todayTotal = useMemo(() => {
    return todayTransactions.reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );
  }, [todayTransactions]);

  // Today's Cash expenses
  const todayCash = useMemo(() => {
    return todayTransactions
      .filter((transaction) => transaction.method === "Cash")
      .reduce(
        (total, transaction) => total + Number(transaction.amount || 0),
        0
      );
  }, [todayTransactions]);

  // Today's UPI expenses
  const todayUPI = useMemo(() => {
    return todayTransactions
      .filter((transaction) => transaction.method === "UPI")
      .reduce(
        (total, transaction) => total + Number(transaction.amount || 0),
        0
      );
  }, [todayTransactions]);

  // Current month's total expense
  const monthlyTotal = useMemo(() => {
    return transactions
      .filter((transaction) => {
        if (!transaction.createdAt) return false;

        return (
          getIndiaMonthKey(new Date(transaction.createdAt)) ===
          currentMonthKey
        );
      })
      .reduce(
        (total, transaction) => total + Number(transaction.amount || 0),
        0
      );
  }, [transactions, currentMonthKey]);

  // Sort newest transactions first
  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )
      .slice(0, 5);
  }, [transactions]);

const todayDate = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.webp"
              alt="FamExpense logo"
              width={40}
              height={40}
              className="rounded-xl"
              priority
            />

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                FamExpense
              </h1>
              <p className="text-xs text-muted">
                Family Expense Tracker
              </p>
            </div>
          </div>

          <div className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium">
            Father
          </div>
          <LogoutButton />
        </header>

        {/* Page heading */}
        <section className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-sm text-muted">
              <CalendarDays size={14} className="mr-1 inline" />
              {todayDate}
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Dashboard
            </h2>

            <p className="mt-1 text-sm text-muted">
              Here&apos;s your household expense overview.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchTransactions}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </section>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>

            <button
              type="button"
              onClick={fetchTransactions}
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {/* Main totals */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-primary p-5 text-white shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-sm text-white/80">
                Today&apos;s Expenses
              </span>
              <Wallet size={21} />
            </div>

            <p className="text-3xl font-bold">
              {loading ? "..." : formatCurrency(todayTotal)}
            </p>

            <p className="mt-2 text-sm text-white/75">
              {loading
                ? "Loading transactions..."
                : `${todayTransactions.length} transactions today`}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-sm text-muted">
                This Month
              </span>
              <ArrowUpRight size={21} className="text-primary" />
            </div>

            <p className="text-3xl font-bold text-foreground">
              {loading ? "..." : formatCurrency(monthlyTotal)}
            </p>

            <p className="mt-2 text-sm text-muted">
              Total recorded expenses this month
            </p>
          </div>
        </section>

        {/* Payment breakdown */}
        <section className="mb-8">
          <h3 className="mb-3 text-lg font-semibold">
            Payment Breakdown
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-border bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-primary-light p-3 text-primary">
                  <Banknote size={22} />
                </div>

                <div>
                  <p className="text-sm text-muted">Cash</p>
                  <p className="text-xl font-bold">
                    {loading ? "..." : formatCurrency(todayCash)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-border bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-pista p-3 text-primary-dark">
                  <Smartphone size={22} />
                </div>

                <div>
                  <p className="text-sm text-muted">UPI</p>
                  <p className="text-xl font-bold">
                    {loading ? "..." : formatCurrency(todayUPI)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recent transactions */}
        <section className="overflow-hidden rounded-2xl border border-border bg-white">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <Link
  href="/history"
  className="flex items-center gap-1 text-xs font-semibold text-primary"
>
  History
  <ChevronRight size={15} />
</Link>
            </div>

            <ReceiptText size={21} className="text-primary" />
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center">
              <RefreshCw
                size={25}
                className="mx-auto mb-3 animate-spin text-primary"
              />
              <p className="text-sm text-muted">
                Loading transactions...
              </p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <ReceiptText
                size={30}
                className="mx-auto mb-3 text-muted"
              />
              <p className="font-medium">
                No transactions yet
              </p>
              <p className="mt-1 text-sm text-muted">
                Expenses added by Mother will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentTransactions.map((transaction) => (
                <div
                  key={transaction._id}
                  className="flex items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                      <ReceiptText size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {transaction.title}
                      </p>

                      <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted">
                        <Clock3 size={12} />

                        {transaction.createdAt
                          ? new Date(
                              transaction.createdAt
                            ).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "Asia/Kolkata",
                            })
                          : "Date unavailable"}

                        <span>·</span>
                        {transaction.method}
                      </p>
                    </div>
                  </div>

                  <p className="shrink-0 text-sm font-bold">
                    {formatCurrency(Number(transaction.amount || 0))}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="py-6 text-center text-xs text-muted">
          FamExpense · Simple family expense tracking
        </footer>
      </div>
    </main>
  );
}
