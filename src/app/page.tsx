import { TicketForm } from "@/components/ticket-form";
import { PROPERTY_ADDRESS } from "@/lib/constants";

export default function Home() {
  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <div className="rounded-[28px] border border-border bg-[linear-gradient(180deg,#f8fafc_0%,#eef1f5_100%)] px-6 py-8 sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
            Resident Services
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Maintenance Request
          </h1>
          <p className="mt-3 text-base font-medium text-slate-700">
            {PROPERTY_ADDRESS}
          </p>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-slate-600">
            Submit a maintenance request for Unit A or Unit B and we&apos;ll follow
            up as soon as possible.
          </p>
        </div>

        <TicketForm />
      </div>
    </main>
  );
}
