import { cookies } from "next/headers";
import { ReactNode } from "react";
import { isValidOpenPromoSession, SESSION_COOKIE } from "@/lib/openPromoAccess";

export default async function OpenPromoGate({ children, destination }: { children: ReactNode; destination: string }) {
  const cookieStore = await cookies();
  if (isValidOpenPromoSession(cookieStore.get(SESSION_COOKIE)?.value)) return children;

  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f7f8] px-6 text-[#111827]">
      <section className="w-full max-w-sm border border-gray-200 bg-white p-8 shadow-[0_12px_36px_rgba(15,23,42,0.08)]">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2563eb]">Private case study</p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight">OpenPromo</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">Enter the password to view this case study.</p>
        <form action="/api/openpromo-access" method="post" className="mt-7 space-y-3">
          <input name="next" type="hidden" value={destination} />
          <label className="sr-only" htmlFor="openpromo-password">Password</label>
          <input
            autoComplete="current-password"
            className="w-full border border-gray-300 bg-white px-3 py-3 text-base outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
            id="openpromo-password"
            name="password"
            required
            type="password"
          />
          <button className="w-full bg-[#111827] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2" type="submit">
            View case study
          </button>
        </form>
      </section>
    </main>
  );
}
