import { useEffect, useState } from "react";

import { API_URL } from "@/shared/config/env";
import { cachedGet, createApi } from "@/shared/lib/http";

/**
 * Documentos legales vigentes (tbl_auth_docs), los mismos que abre el front principal
 * al registrarse: "Datos" = política de tratamiento de datos, "TyC" = términos y
 * condiciones. Cada uno trae una URL externa o un archivo del gestor (node_id).
 */
export type LegalDocType = "Datos" | "TyC";

type AuthDoc = { auth_doc_id: number; type: string; url?: string | null; node_id?: string | null };

const api = createApi("/auth");

const docUrl = (doc: AuthDoc) =>
  doc.url || (doc.node_id ? `${API_URL}/nodes/download/${encodeURIComponent(doc.node_id)}` : undefined);

/** URLs vigentes por tipo. Si hay varios activos del mismo tipo gana el más reciente. */
export const LegalDocsService = {
  async urls(): Promise<Partial<Record<LegalDocType, string>>> {
    const docs = await cachedGet<AuthDoc[]>(api, "/active-docs", undefined, { ttlMs: 10 * 60_000 });
    const out: Partial<Record<LegalDocType, string>> = {};
    for (const doc of [...(Array.isArray(docs) ? docs : [])].sort((a, b) => a.auth_doc_id - b.auth_doc_id)) {
      const url = docUrl(doc);
      if (url && (doc.type === "Datos" || doc.type === "TyC")) out[doc.type] = url;
    }
    return out;
  },
};

/** URL del documento vigente; undefined mientras carga o si no hay ninguno activo. */
export const useLegalDocUrl = (type: LegalDocType) => {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let alive = true;
    LegalDocsService.urls()
      .then(urls => alive && setUrl(urls[type]))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [type]);
  return url;
};
