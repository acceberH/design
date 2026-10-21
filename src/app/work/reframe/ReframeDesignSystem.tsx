import Image from "next/image";

export default function ReframeDesignSystem() {
  return (
    <section id="system" className="border-t border-gray-200 px-6 py-16 sm:py-20">
      <div className="mb-10 max-w-[760px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#315C4C]">Design system</p>
        <h2 className="mt-3 text-[30px] font-medium leading-tight tracking-[-0.025em] text-gray-900 sm:text-[36px]">A visual system that makes the redesign feel like Reframe.</h2>
        <p className="mt-5 text-[17px] leading-8 text-gray-600">The rebrand became tangible through a reusable component language: warm cream surfaces, forest-green actions, calm typography, and supportive states that make the onboarding feel personal rather than clinical.</p>
      </div>

      <figure>
        <div className="flex justify-center">
          <Image
            src="/design-system/reframe-component.svg"
            alt="Reframe design system component sheet showing typography, colors, controls, and interface patterns"
            width={1120}
            height={1622}
            unoptimized
            className="h-auto w-full max-w-[720px]"
          />
        </div>
        <figcaption className="mt-5 px-1 text-[13px] leading-6 text-gray-500">
          Component study: the visual language, interaction patterns, and reusable UI details behind the proposed onboarding direction.
        </figcaption>
      </figure>
    </section>
  );
}
