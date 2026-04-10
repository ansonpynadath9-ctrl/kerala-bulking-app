import OnboardingForm from "@/components/OnboardingForm";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-12">
      <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
        Kerala Bulking App
      </h1>
      <p className="mt-4 max-w-md text-center text-lg text-foreground/70">
        Track your calories, hit your macros, and bulk up with local Kerala
        foods — whether you&apos;re on a student budget or going all out.
      </p>

      <div className="mt-10 w-full max-w-md">
        <OnboardingForm />
      </div>
    </div>
  );
}
