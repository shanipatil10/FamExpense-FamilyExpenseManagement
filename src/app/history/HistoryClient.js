
"use client";
import Image from "next/image";
import LogoutButton from "@/components/LogoutButton";
import TransactionDetails from "@/components/TransactionDetails";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Leaf,
  Search,
  ReceiptText,
  Banknote,
  Smartphone,
  CalendarDays,
  Clock3,
  X,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

// Get a date key in Indian Standard Time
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

// Get yesterday's date key
const getYesterdayKey = () => {
  const yesterday = new Date(
    `${getIndiaDateKey(new Date())}T00:00:00Z`
  );

  yesterday.setUTCDate(yesterday.getUTCDate() - 1);

  return yesterday.toISOString().slice(0, 10);
};

// Display readable date labels
const getDateLabel = (date) => {
  const transactionDate = new Date(date);
  const dateKey = getIndiaDateKey(transactionDate);

  if (dateKey === getIndiaDateKey(new Date())) {
    return "Today";
  }

  if (dateKey === getYesterdayKey()) {
    return "Yesterday";
  }

  return transactionDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

export default function HistoryPage() {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch real transactions from MongoDB
  const fetchTransactions = useCallback(async (showLoader = true) => {
    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 15000);

    try {
      if (showLoader) {
        setLoading(true);
      }

      setError("");

      const response = await fetch("/api/transactions", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || data.error || "Failed to load transactions."
        );
      }

      if (!Array.isArray(data.transactions)) {
        throw new Error("Invalid transaction data received.");
      }

      // Keep MongoDB ID and provide id for the details component
      const formattedTransactions = data.transactions.map((transaction) => ({
        ...transaction,
        id: transaction._id,
      }));

      setTransactions(formattedTransactions);
    } catch (err) {
      console.error("History fetch error:", err);

      if (err.name === "AbortError") {
        setError("Request timed out. Please check your connection.");
      } else {
        setError(err.message || "Something went wrong.");
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  // Load transactions when the page opens
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransactions(false);
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchTransactions]);

  // Search and payment method filtering
  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((transaction) => {
        const matchesSearch = (transaction.title || "")
          .toLowerCase()
          .includes(search.toLowerCase().trim());

        const matchesMethod =
          methodFilter === "All" ||
          transaction.method === methodFilter;

        return matchesSearch && matchesMethod;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [transactions, search, methodFilter]);

  // Total of currently displayed transactions
  const totalAmount = filteredTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.amount || 0),
    0
  );

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    return filteredTransactions.reduce((groups, transaction) => {
      const label = getDateLabel(transaction.createdAt);

      if (!groups[label]) {
        groups[label] = [];
      }

      groups[label].push(transaction);

      return groups;
    }, {});
  }, [filteredTransactions]);

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3">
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
          </Link>

          <Link
            href="/admin"
            className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium transition hover:bg-primary-light"
          >
            Dashboard
          </Link>
          <LogoutButton />
        </header>

        {/* Heading */}
        <section className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-sm text-muted">
              <CalendarDays size={14} className="mr-1 inline" />
              Expense records
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Transaction History
            </h2>

            <p className="mt-1 text-sm text-muted">
              View and find all household expenses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchTransactions()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60"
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
              onClick={() => fetchTransactions()}
              className="font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {/* Total summary */}
        <section className="mb-6 rounded-2xl bg-primary p-5 text-white">
          <p className="text-sm text-white/80">
            Total of displayed transactions
          </p>

          <p className="mt-2 text-3xl font-bold">
            {loading ? "..." : formatCurrency(totalAmount)}
          </p>

          <p className="mt-2 text-sm text-white/75">
            {loading
              ? "Loading transactions..."
              : `${filteredTransactions.length} transactions`}
          </p>
        </section>

        {/* Search and filters */}
        <section className="mb-6 space-y-4">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search expenses..."
              className="w-full rounded-xl border border-border bg-white py-3 pl-11 pr-11 text-sm outline-none transition focus:border-primary"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
              >
                <X size={17} />
              </button>
            )}
          </div>

          {/* Payment filters */}
          <div className="flex flex-wrap gap-2">
            {["All", "Cash", "UPI"].map((method) => (
              <button
                type="button"
                key={method}
                onClick={() => setMethodFilter(method)}
                className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                  methodFilter === method
                    ? "bg-primary text-white"
                    : "border border-border bg-white text-muted hover:bg-primary-light"
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </section>

        {/* Transaction groups */}
        <section className="space-y-6">
          {loading ? (
            <div className="rounded-2xl border border-border bg-white px-5 py-12 text-center">
              <RefreshCw
                size={28}
                className="mx-auto mb-3 animate-spin text-primary"
              />

              <p className="text-sm text-muted">
                Loading transaction history...
              </p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white px-5 py-12 text-center">
              <ReceiptText
                size={34}
                className="mx-auto mb-3 text-muted"
              />

              <h3 className="font-semibold">
                No transactions found
              </h3>

              <p className="mt-1 text-sm text-muted">
                Try changing your search or payment filter.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setMethodFilter("All");
                }}
                className="mt-4 text-sm font-semibold text-primary hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            Object.entries(groupedTransactions).map(
              ([date, dateTransactions]) => {
                const dayTotal = dateTransactions.reduce(
                  (total, transaction) =>
                    total + Number(transaction.amount || 0),
                  0
                );

                return (
                  <div key={date}>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-foreground">
                        {date}
                      </h3>

                      <span className="text-sm font-semibold text-muted">
                        {formatCurrency(dayTotal)}
                      </span>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-border bg-white">
                      {dateTransactions.map((transaction) => (
                        <button
                          key={transaction._id}
                          type="button"
                          onClick={() =>
                            setSelectedTransaction(transaction)
                          }
                          className="flex w-full items-center justify-between gap-3 border-b border-border px-4 py-4 text-left transition hover:bg-primary-light/40 last:border-b-0 sm:px-5"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                transaction.method === "Cash"
                                  ? "bg-primary-light text-primary"
                                  : "bg-pista text-primary-dark"
                              }`}
                            >
                              {transaction.method === "Cash" ? (
                                <Banknote size={20} />
                              ) : (
                                <Smartphone size={20} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">
                                {transaction.title}
                              </p>

                              <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted">
                                <Clock3 size={12} />

                                {new Date(
                                  transaction.createdAt
                                ).toLocaleTimeString("en-IN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  timeZone: "Asia/Kolkata",
                                })}

                                <span>·</span>
                                {transaction.method}
                              </p>
                            </div>
                          </div>

                          <p className="shrink-0 text-sm font-bold">
                            {formatCurrency(transaction.amount)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
            )
          )}
        </section>

        <footer className="py-8 text-center text-xs text-muted">
          FamExpense · Simple family expense tracking
        </footer>
      </div>

      {/* Transaction details modal */}
      <TransactionDetails
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </main>
  );
}
