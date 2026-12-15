import { useEffect } from "react";

/** Título de la pestaña mientras la vista está montada; al salir vuelve el anterior. */
export const useDocumentTitle = (title: string) => {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
};
