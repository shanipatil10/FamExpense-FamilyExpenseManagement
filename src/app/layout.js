
import "./globals.css";

export const metadata = {
  title: "FamExpense | Family Expense Tracker",
  description: "Simple and transparent household expense tracking.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
