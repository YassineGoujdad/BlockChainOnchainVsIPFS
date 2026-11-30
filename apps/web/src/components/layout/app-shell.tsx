"use client";

import { useState } from "react";
import Sidebar from "./sidebar";
import Header from "./header";

/**
 * Page chrome: fixed sidebar on desktop, slide-in drawer on smaller screens.
 * Pure presentation — holds only the drawer open/closed state.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />

      {navOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] lg:hidden"
          onClick={() => setNavOpen(false)}
          aria-hidden
        />
      )}

      <div className="min-h-screen lg:pl-64">
        <Header onMenuClick={() => setNavOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
