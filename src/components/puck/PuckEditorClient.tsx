"use client";

import "@puckeditor/core/puck.css";
import { useState } from "react";
import { Puck } from "@puckeditor/core";
import { useRouter, useSearchParams } from "next/navigation";
import { puckConfig, type PuckMetadata } from "@/lib/puck/config";
import type { PuckPageData } from "@/types/puck";

export default function PuckEditorClient({
  initialData,
  metadata,
  page,
  locale,
}: {
  initialData: PuckPageData;
  metadata: PuckMetadata;
  page: string;
  locale: string;
}) {
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <div className="h-screen w-screen bg-white text-black">
      {error && <p role="alert" className="fixed inset-x-0 bottom-0 z-50 bg-red-50 p-4 text-red-900">{error}</p>}
      <Puck
        config={puckConfig}
        data={initialData}
        metadata={metadata}
        height="100dvh"
        headerTitle={`${page} / ${locale}`}
        headerPath={`/${locale}/${page === "home" ? "" : page}`}
        onPublish={async (data) => {
          setError("");
          try {
            const response = await fetch(`/api/cms/puck?page=${page}&locale=${locale}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ data }),
            });
            if (!response.ok || !(await response.json()).ok) throw new Error("Publish failed");
          } catch {
            setError("Publiceren is mislukt. Controleer je verbinding en toegang. Je wijzigingen staan nog in de editor.");
            return;
          }

          router.refresh();
          const returnTo = searchParams.get("returnTo");
          if (returnTo?.startsWith("/")) {
            const target = new URL(returnTo, window.location.origin);
            if (target.origin === window.location.origin) window.open(target.href, "_blank", "noopener,noreferrer");
          }
        }}
        iframe={{ enabled: false }}
      />
    </div>
  );
}
