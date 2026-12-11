import { type FormEvent, useState } from "react";

import { routes, whatsappUrl } from "@/lib/links";
import { Reveal, TitleAccent } from "@/components/ui/Reveal";

/**
 * "No te pierdas el próximo evento" (110:4089).
 * El backend aún no tiene un endpoint de alertas (useAlerts está deshabilitado en
 * el front principal), así que el formulario abre el chat de WhatsApp de atención
 * con el número del cliente ya escrito.
 */
export const Alerts = () => {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (!/^3\d{9}$/.test(digits)) {
      setError("Escribe un celular colombiano de 10 dígitos que empiece por 3.");
      return;
    }
    setError(null);
    window.open(
      whatsappUrl(
        `Hola, quiero que me avisen por WhatsApp cuando abra el próximo evento. Mi celular es +57 ${digits}.`,
      ),
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <section className="bg-bg-dark px-5 py-16 md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <Reveal variant="left" className="flex flex-col gap-2">
          <h2 className="text-display-l text-text-on-dark">No te pierdas el próximo evento</h2>
          <TitleAccent />
          <p className="max-w-[520px] text-lg leading-7 text-text-on-dark-muted">
            Te avisamos por WhatsApp cuando abra una subasta con el vehículo que buscas.
          </p>
        </Reveal>
        <Reveal variant="right" delay={150}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex h-[52px] items-center gap-2 rounded-lg border border-border-dark bg-surface-dark-2 px-4 focus-within:border-text-on-dark-muted sm:w-80">
              <span className="text-label-m text-text-on-dark">+57</span>
              <span className="h-5 w-px bg-border-dark" />
              <span className="sr-only">Tu número de celular</span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={12}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Tu número de celular"
                aria-invalid={!!error}
                aria-describedby={error ? "alerts-error" : undefined}
                className="w-full bg-transparent text-base text-text-on-dark placeholder:text-text-on-dark-muted focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-action-primary px-7 py-4 text-label-m text-surface-light transition-colors hover:bg-action-primary-hover"
            >
              Avísame
            </button>
          </div>
          {error && (
            <p id="alerts-error" role="alert" className="text-caption text-brand-red">
              {error}
            </p>
          )}
          <p className="text-caption text-text-on-dark-muted">
            Al continuar aceptas la{" "}
            <a href={routes.help} className="underline">
              política de tratamiento de datos
            </a>
            .
          </p>
        </form>
        </Reveal>
      </div>
    </section>
  );
};
