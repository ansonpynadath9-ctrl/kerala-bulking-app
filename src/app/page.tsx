import OnboardingForm from "@/components/OnboardingForm";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center px-6 py-20">
      <h1 className="text-4xl font-bold tracking-wide text-white sm:text-5xl">
        Kerala Bulking
      </h1>
      <p className="mt-5 max-w-lg text-center text-lg leading-relaxed tracking-wide text-zinc-400">
        Track your calories, hit your macros, and bulk up with local Kerala
        foods — whether you&apos;re on a student budget or going all out.
      </p>

      <div className="mt-14 w-full max-w-md">
        <OnboardingForm />
      </div>
    </div>
  );
}
