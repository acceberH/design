import Link from "next/link";

export default function PublicPreviewPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f4f7f8] px-4 pb-16 pt-32 text-[#1a1a2e] sm:px-6 sm:pt-40">
      <section className="mx-auto max-w-[1000px] text-center">
        <p className="mb-8 inline-flex rounded-full border border-black/10 bg-white/75 px-6 py-2.5 text-sm font-medium shadow-sm">Hi, I&apos;m Rebecca 👋</p>
        <h1 className="mx-auto max-w-3xl text-[42px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[48px]">
          I design and build AI products that bring clarity to complexity and drive real impact.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-black/55">
          3+ years designing and building AI-powered products, focusing on real-world workflows and impact.
        </p>
      </section>

      <section className="relative mx-auto mt-24 max-w-[75vw]" aria-labelledby="work-preview-heading">
        <p id="work-preview-heading" className="mb-6 text-[13px] font-semibold uppercase tracking-widest text-black/35">Selected work</p>
        <div className="pointer-events-none select-none space-y-4 blur-xl" aria-hidden="true">
          <div className="h-[360px] rounded-2xl bg-[linear-gradient(135deg,#365c77,#9cc4d8_58%,#e9f0f2)]" />
          <div className="h-[360px] rounded-2xl bg-[linear-gradient(135deg,#d1d9cc,#6e8874_55%,#d9e2e1)]" />
          <div className="h-[360px] rounded-2xl bg-[linear-gradient(135deg,#373941,#a8b0bc_55%,#eff1f3)]" />
        </div>
        <div className="absolute inset-0 grid place-items-center bg-[#f4f7f8]/25 px-5">
          <div className="w-full max-w-sm border border-black/15 bg-[#fafaf8]/95 p-7 text-center shadow-[0_16px_48px_rgba(20,28,34,0.14)] backdrop-blur-sm sm:p-9">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45">Private case studies</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em]">View the work behind the outcomes.</h2>
            <p className="mt-3 text-sm leading-6 text-black/60">Enter the shared password to access the full portfolio.</p>
            <Link className="mt-7 inline-flex w-full items-center justify-center bg-[#1d1b19] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#393532] focus:outline-none focus:ring-2 focus:ring-[#1d1b19] focus:ring-offset-2" href="/access?next=/">
              Unlock case studies
            </Link>
            <p className="mt-3 text-xs text-black/45">Hint: the password is on the resume.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
