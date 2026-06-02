import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resource Capacity MVP",
  description: "Personnel allocation and capacity planning for architecture and construction teams",
};

const navItems = [
  ["Dashboard", "/"],
  ["Allocations", "/allocations"],
  ["Projects", "/projects"],
  ["Role Capacity", "/role-capacity"],
  ["Incoming Check", "/incoming"],
  ["Export", "/export"],
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="app-header">
          <div>
            <p className="eyebrow">Personnel planning MVP</p>
            <h1>Resource Capacity Planner</h1>
          </div>
          <nav className="main-nav" aria-label="Main navigation">
            {navItems.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="page-shell">{children}</main>
      </body>
    </html>
  );
}
