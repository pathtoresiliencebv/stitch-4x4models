import { isCasdoorConfigured, isLocalDevAuthEnabled, isBase44AuthEnabled } from "@/lib/auth/casdoor";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

export const metadata = {
  robots: { index: false, follow: false },
  alternates: null,
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; returnTo?: string }>;
}) {
  const params = await searchParams;
  const returnTo = params.returnTo || "/";
  const loginHref = `/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
  const localDevAuth = isLocalDevAuthEnabled();
  const base44 = isBase44AuthEnabled();
  const unavailable = !base44 && !localDevAuth && !isCasdoorConfigured();

  return (
    <main className="min-h-screen bg-paper px-4 py-24 text-ink">
      <section className="mx-auto flex min-h-[64vh] w-full max-w-xl flex-col justify-center">
        <div className="border border-outline-variant/20 bg-white p-8 shadow-[0_28px_80px_-56px_rgba(23,21,19,0.7)] sm:p-10">
          <div className="mb-8 flex items-center gap-4">
            <span className="inline-flex h-12 w-12 items-center justify-center border border-primary/25 bg-primary/10 text-[#855311]">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <p className="font-label text-xs font-bold uppercase tracking-[0.18em] text-[#855311]">
                Secure login
              </p>
              <h1 className="font-headline text-3xl font-bold uppercase leading-none text-ink">
                Inloggen bij 4x4models
              </h1>
            </div>
          </div>

          {unavailable ? (
            <p role="alert" className="mb-6 text-ink">
              Inloggen is momenteel niet beschikbaar. Probeer het later opnieuw.
            </p>
          ) : null}
          {!unavailable && params.auth === "failed" ? (
            <p role="alert" className="mb-6 text-red-800">Inloggen is niet gelukt. Probeer het opnieuw.</p>
          ) : null}

          {base44 ? (
            <form method="post" action="/api/auth/login" className="grid gap-5">
              <p>Gebruik je bestaande Base44-account voor 4x4Models.</p>
              <input type="hidden" name="returnTo" value={returnTo} />
              <label className="grid gap-2 font-semibold">
                E-mailadres
                <input className="min-w-0 border border-ink-soft p-3" type="email" name="email" autoComplete="username" required />
              </label>
              <label className="grid gap-2 font-semibold">
                Wachtwoord
                <input className="min-w-0 border border-ink-soft p-3" type="password" name="password" autoComplete="current-password" required />
              </label>
              <button type="submit" className="bg-ink px-5 py-4 font-bold text-white hover:bg-[#855311]">Inloggen</button>
              <a className="py-3 underline" href="https://stimulating-growth-suite-ai.base44.app/login">
                Wachtwoord vergeten? Open Base44
              </a>
            </form>
          ) : (
          <a
            className="inline-flex w-full items-center justify-center gap-3 bg-ink px-6 py-4 font-label text-sm font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#855311]"
            href={unavailable ? "/" : loginHref}
          >
            {unavailable ? "Terug naar de website" : localDevAuth ? "Open lokale admin" : "Verder met Casdoor"}
            <ArrowRight className="h-4 w-4" />
          </a>
          )}

          {isCasdoorConfigured() && <p className="mt-6 text-center text-sm text-on-surface-variant">
            Nog geen account?{" "}
            <Link className="font-bold text-[#855311] hover:underline" href={`/register?returnTo=${encodeURIComponent(returnTo)}`}>
              Account aanmaken
            </Link>
          </p>}
        </div>
      </section>
    </main>
  );
}
