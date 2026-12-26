import Link from "next/link";

export default function CmsUnavailable() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16 text-[#171411]">
      <h1 className="text-2xl font-bold">Beheer tijdelijk niet beschikbaar</h1>
      <p role="alert" className="my-5">
        De gegevens konden niet worden geladen. Controleer de Base44-verbinding en
        toegangsrechten en vernieuw de pagina. Bewerken is uitgeschakeld om verlies van inhoud te voorkomen.
      </p>
      <Link className="inline-block py-3 font-semibold underline" href="/admin">Terug naar dashboard</Link>
    </main>
  );
}
