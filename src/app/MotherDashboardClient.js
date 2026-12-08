
"use client";
import Image from "next/image";
import LogoutButton from "@/components/LogoutButton";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Wallet,
  Plus,
  Clock3,
  CalendarDays,
  CreditCard,
  Banknote,
  CheckCircle2,
  Leaf,
  ChevronRight,
  ReceiptText,
  IndianRupee,
} from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatTime = (date) =>
  new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default function MotherDashboard() {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // FETCH TRANSACTIONS FROM DATABASE
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setError("");

        const response = await fetch("/api/transactions");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to load transactions."
          );
        }

        const formattedTransactions = (
          data.transactions || []
        ).map((transaction) => ({
          ...transaction,
          id: transaction._id,
          paymentMethod: transaction.method,
        }));

        setTransactions(formattedTransactions);
      } catch (err) {
        setError(err.message || "Unable to load transactions.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  const today = new Date();

  const todaysTransactions = transactions.filter((transaction) => {
    const date = new Date(transaction.createdAt);

    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  });

  const todaysTotal = todaysTransactions.reduce(
    (total, transaction) => total + transaction.amount,
    0
  );

  const cashTotal = todaysTransactions
    .filter((transaction) => transaction.paymentMethod === "Cash")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const upiTotal = todaysTransactions
    .filter((transaction) => transaction.paymentMethod === "UPI")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  // ADD EXPENSE TO DATABASE
  const handleAddExpense = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess(false);

    const expenseAmount = Number(amount);

    if (!title.trim()) {
      setError("Please enter an expense title.");
      return;
    }

    if (!Number.isFinite(expenseAmount) || expenseAmount <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          amount: expenseAmount,
          method: paymentMethod,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to add expense."
        );
      }

      const savedTransaction = data.transaction || data.data;

      if (!savedTransaction) {
        throw new Error(
          "The server returned no saved transaction."
        );
      }

      const formattedTransaction = {
        ...savedTransaction,
        id: savedTransaction._id,
        paymentMethod: savedTransaction.method,
      };

      setTransactions((previous) => [
        formattedTransaction,
        ...previous,
      ]);

      setTitle("");
      setAmount("");
      setPaymentMethod("Cash");
      setSuccess(true);

      window.setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(
        err.message || "Something went wrong while adding the expense."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">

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
              <h1 className="text-xl font-bold tracking-tight text-primary">
                FamExpense
              </h1>
              <p className="text-xs text-muted">
                Family Expense Tracker
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">Mother</p>
              <p className="text-xs text-muted">Expense Manager</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pista text-sm font-bold text-primary-dark">
              M
            </div>
            <LogoutButton />
          </div>

        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">

        {/* WELCOME */}
        <section className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">

          <div>
            <p className="mb-2 text-sm font-medium text-primary">
              YOUR FAMILY FINANCES
            </p>

            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Good day, Mother! <span>🌿</span>
            </h2>

            <p className="mt-2 text-sm text-muted">
              Keep your daily household expenses up to date.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted">
            <CalendarDays size={17} className="text-primary" />
            {formatDate(today)}
          </div>

        </section>

        {/* TODAY SUMMARY */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {/* TOTAL */}
          <div className="rounded-2xl bg-primary p-5 text-white shadow-sm sm:col-span-1">

            <div className="flex items-center justify-between">
              <p className="text-sm text-white/80">
                Today&apos;s Total Expenses
              </p>

              <div className="rounded-xl bg-white/15 p-2">
                <Wallet size={20} />
              </div>
            </div>

            <h3 className="mt-5 text-3xl font-bold tracking-tight">
              {formatCurrency(todaysTotal)}
            </h3>

            <p className="mt-2 text-xs text-white/75">
              {todaysTransactions.length} transactions recorded today
            </p>

          </div>

          {/* CASH */}
          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Cash Expenses</p>

              <div className="rounded-xl bg-primary-light p-2 text-primary">
                <Banknote size={20} />
              </div>
            </div>

            <h3 className="mt-5 text-2xl font-bold">
              {formatCurrency(cashTotal)}
            </h3>

            <p className="mt-2 text-xs text-muted">
              Today&apos;s cash spending
            </p>

          </div>

          {/* UPI */}
          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">UPI Expenses</p>

              <div className="rounded-xl bg-primary-light p-2 text-primary">
                <CreditCard size={20} />
              </div>
            </div>

            <h3 className="mt-5 text-2xl font-bold">
              {formatCurrency(upiTotal)}
            </h3>

            <p className="mt-2 text-xs text-muted">
              Today&apos;s digital payments
            </p>

          </div>

        </section>

        {/* FORM AND RECENT TRANSACTIONS */}
        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">

          {/* ADD EXPENSE FORM */}
          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">

            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary-light p-2.5 text-primary">
                <Plus size={21} />
              </div>

              <div>
                <h3 className="font-bold text-lg">
                  Add New Expense
                </h3>

                <p className="text-xs text-muted">
                  Record your household spending
                </p>
              </div>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-5">

              {/* TITLE */}
              <div>
                <label
                  htmlFor="expense-title"
                  className="mb-2 block text-sm font-semibold"
                >
                  Expense Title
                </label>

                <input
                  id="expense-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Grocery Shopping"
                  maxLength={80}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              {/* AMOUNT */}
              <div>
                <label
                  htmlFor="expense-amount"
                  className="mb-2 block text-sm font-semibold"
                >
                  Amount
                </label>

                <div className="flex items-center rounded-xl border border-border bg-background px-4 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10">

                  <IndianRupee size={19} className="text-muted" />

                  <input
                    id="expense-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full bg-transparent px-3 py-3 text-lg font-semibold outline-none"
                  />

                </div>
              </div>

              {/* PAYMENT METHOD */}
              <div>
                <label className="mb-3 block text-sm font-semibold">
                  Payment Method
                </label>

                <div className="grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Cash")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${
                      paymentMethod === "Cash"
                        ? "border-primary bg-primary-light text-primary"
                        : "border-border bg-white text-muted hover:bg-background"
                    }`}
                  >
                    <Banknote size={19} />
                    Cash
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("UPI")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-4 text-sm font-semibold transition ${
                      paymentMethod === "UPI"
                        ? "border-primary bg-primary-light text-primary"
                        : "border-border bg-white text-muted hover:bg-background"
                    }`}
                  >
                    <CreditCard size={19} />
                    UPI
                  </button>

                </div>
              </div>

              {/* ERROR */}
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* SUCCESS */}
              {success && (
                <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                  <CheckCircle2 size={18} />
                  Expense added successfully!
                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus size={19} />
                {isSubmitting ? "Saving Expense..." : "Add Expense"}
              </button>

            </form>

            <p className="mt-4 text-center text-xs text-muted">
              Your expense will be recorded with its date and time.
            </p>

          </div>

          {/* RECENT TRANSACTIONS */}
          <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6 lg:col-span-3">

            <div className="mb-6 flex items-center justify-between gap-3">

              <div>
                <h3 className="text-lg font-bold">
                  Recent Transactions
                </h3>

                <p className="mt-1 text-xs text-muted">
                  Your latest household expenses
                </p>
              </div>

              <div className="rounded-lg bg-primary-light p-2 text-primary">
                <ReceiptText size={20} />
              </div>

            </div>

            <div className="space-y-3">

              {isLoading ? (
                <div className="py-12 text-center text-sm text-muted">
                  Loading transactions...
                </div>
              ) : sortedTransactions.length === 0 ? (
                <div className="py-12 text-center">

                  <ReceiptText
                    size={35}
                    className="mx-auto mb-3 text-pista-accent"
                  />

                  <p className="font-semibold">
                    No expenses yet
                  </p>

                  <p className="mt-1 text-sm text-muted">
                    Your added expenses will appear here.
                  </p>

                </div>
              ) : (
                sortedTransactions.slice(0, 4).map((transaction) => (

                  <div
                    key={transaction.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 p-3 transition hover:bg-background sm:p-4"
                  >

                    <div className="flex min-w-0 items-center gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">

                        {transaction.paymentMethod === "Cash" ? (
                          <Banknote size={20} />
                        ) : (
                          <CreditCard size={20} />
                        )}

                      </div>

                      <div className="min-w-0">

                        <p className="truncate text-sm font-semibold">
                          {transaction.title}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">

                          <span className="flex items-center gap-1">
                            <Clock3 size={12} />
                            {formatTime(transaction.createdAt)}
                          </span>

                          <span>•</span>

                          <span>
                            {formatDate(transaction.createdAt)}
                          </span>

                        </div>

                      </div>

                    </div>

                    <div className="shrink-0 text-right">

                      <p className="text-sm font-bold">
                        {formatCurrency(transaction.amount)}
                      </p>

                      <span
                        className={`mt-1 inline-block rounded-md px-2 py-1 text-[10px] font-semibold ${
                          transaction.paymentMethod === "Cash"
                            ? "bg-primary-light text-primary"
                            : "bg-pista text-primary-dark"
                        }`}
                      >
                        {transaction.paymentMethod}
                      </span>

                    </div>

                  </div>

                ))
              )}

            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">

              <p className="text-xs text-muted">
                Showing latest {Math.min(4, sortedTransactions.length)} transactions
              </p>
 <p className="text-xs text-muted">For more, Contact Admin</p>
            </div>
             
          </div>

        </section>

        {/* FOOTER */}
        <footer className="mt-10 border-t border-border py-6 text-center">
          <p className="text-xs text-muted">
            FamExpense · Making family finances transparent 🌿
          </p>
        </footer>

      </div>
    </main>
  );
}
