
"use client";

import {
  X,
  ReceiptText,
  Banknote,
  Smartphone,
  CalendarDays,
  Clock3,
  UserRound,
  Hash,
} from "lucide-react";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function TransactionDetails({
  transaction,
  onClose,
}) {
  if (!transaction) return null;

  const date = new Date(transaction.createdAt);

  const formattedDate = date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formattedTime = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-details-title"
        className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2
              id="transaction-details-title"
              className="text-lg font-bold"
            >
              Transaction Details
            </h2>
            <p className="mt-1 text-xs text-muted">
              Complete expense information
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close transaction details"
            className="rounded-full bg-primary-light p-2 text-primary transition hover:bg-pista"
          >
            <X size={19} />
          </button>
        </div>

        {/* Amount */}
        <div className="mb-6 rounded-2xl bg-primary-light px-5 py-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-primary">
            <ReceiptText size={24} />
          </div>

          <p className="text-sm text-muted">Total Amount</p>

          <p className="mt-1 text-3xl font-bold text-primary-dark">
            {formatCurrency(transaction.amount)}
          </p>

          <p className="mt-2 text-sm font-medium text-foreground">
            {transaction.title}
          </p>
        </div>

        {/* Details */}
        <div className="space-y-5">
          <DetailRow
            icon={
              transaction.method === "Cash" ? (
                <Banknote size={19} />
              ) : (
                <Smartphone size={19} />
              )
            }
            label="Payment Method"
            value={transaction.method}
          />

          <DetailRow
            icon={<CalendarDays size={19} />}
            label="Date"
            value={formattedDate}
          />

          <DetailRow
            icon={<Clock3 size={19} />}
            label="Time"
            value={formattedTime}
          />

          <DetailRow
            icon={<UserRound size={19} />}
            label="Added By"
            value={transaction.createdBy || "Mother"}
          />

          <DetailRow
            icon={<Hash size={19} />}
            label="Transaction ID"
            value={`#${transaction.id}`}
          />
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="mt-7 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
        >
          Close Details
        </button>
      </div>
    </div>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-primary-light p-2 text-primary">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-1 wrap-break-word text-sm font-semibold">
          {value}
        </p>
      </div>
    </div>
  );
}
