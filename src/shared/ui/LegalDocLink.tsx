import type { AnchorHTMLAttributes } from "react";

import { type LegalDocType, LegalDocsService, useLegalDocUrl } from "@/shared/api/legalDocs.service";

/**
 * Enlace a un documento legal vigente (política de datos o términos), en otra pestaña.
 * Si se hace clic antes de que llegue la URL, abre la pestaña de una vez (para que el
 * navegador no la bloquee) y la dirige al documento cuando responde el servidor.
 */
export const LegalDocLink = ({
  doc,
  children,
  ...rest
}: { doc: LegalDocType } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target">) => {
  const url = useLegalDocUrl(doc);

  const openWhenReady = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (url) return;
    e.preventDefault();
    const tab = window.open("", "_blank");
    LegalDocsService.urls()
      .then(urls => {
        const target = urls[doc];
        if (!tab) return;
        if (target) tab.location.href = target;
        else tab.close();
      })
      .catch(() => tab?.close());
  };

  return (
    <a {...rest} href={url ?? "#"} target="_blank" rel="noopener noreferrer" onClick={openWhenReady}>
      {children}
    </a>
  );
};
