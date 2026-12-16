import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, Clock3, Gift, MapPin, Send } from "lucide-react";
import { fetchInvitation, mediaUrl, submitInvitationRsvp } from "@/lib/api";

export const Route = createFileRoute("/e/$slug")({
  head: () => ({ meta: [{ title: "Convite digital" }] }),
  component: PublicInvitationPage,
});

const themeStyles = {
  gold: { background: "#111827", accent: "#d8b15a", tint: "#f6e8c2" },
  rose: { background: "#321d27", accent: "#e7a4ad", tint: "#fae5e8" },
  blue: { background: "#14243a", accent: "#89b9e8", tint: "#e0efff" },
};

function PublicInvitationPage() {
  const { slug } = Route.useParams();
  const query = useQuery({
    queryKey: ["invitation", slug],
    queryFn: () => fetchInvitation(slug),
  });
  const [guestName, setGuestName] = useState("");
  const [attending, setAttending] = useState("yes");
  const [partySize, setPartySize] = useState("1");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  if (query.isLoading) return <Centered text="A abrir o convite…" />;
  if (query.isError || !query.data)
    return <Centered text="Este convite não foi encontrado." />;

  const event = query.data;
  const theme = themeStyles[event.theme];
  const formattedDate = event.event_date
    ? new Date(`${event.event_date}T12:00:00`).toLocaleDateString("pt-PT", {
        dateStyle: "full",
      })
    : null;

  const submit = async (formEvent: React.FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    setSending(true);
    setError("");
    setFeedback("");
    try {
      await submitInvitationRsvp(slug, {
        guest_name: guestName.trim(),
        attending: attending === "yes",
        party_size: attending === "yes" ? Number(partySize) : 1,
        ...(contact.trim() ? { contact: contact.trim() } : {}),
        ...(message.trim() ? { message: message.trim() } : {}),
      });
      setFeedback("Obrigado! A sua resposta foi enviada.");
      setGuestName("");
      setContact("");
      setMessage("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível enviar a confirmação.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <main
      className="min-h-screen px-4 py-8 sm:py-14"
      style={{ backgroundColor: theme.background, color: theme.tint }}
    >
      <article className="mx-auto max-w-2xl overflow-hidden rounded-[2rem] bg-white/5 shadow-2xl ring-1 ring-white/10">
        <header className="relative grid min-h-[360px] place-items-center overflow-hidden px-6 py-16 text-center sm:min-h-[480px]">
          {event.hero_image ? (
            <img
              src={mediaUrl(event.hero_image)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 20%, ${theme.accent}66, transparent 55%)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-black/45" />
          <div className="relative">
            <p
              className="text-sm uppercase tracking-[0.3em]"
              style={{ color: theme.accent }}
            >
              {event.hosts} convidam
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-6xl">
              {event.title}
            </h1>
            {formattedDate && <p className="mt-5 text-lg">{formattedDate}</p>}
          </div>
        </header>

        <div className="space-y-10 px-6 py-10 sm:px-12 sm:py-14">
          {event.description && (
            <p className="whitespace-pre-wrap text-center text-lg leading-relaxed">
              {event.description}
            </p>
          )}

          {(formattedDate || event.event_time || event.venue) && (
            <section className="space-y-4 text-center">
              <h2
                className="text-2xl font-semibold"
                style={{ color: theme.accent }}
              >
                Detalhes
              </h2>
              {formattedDate && (
                <p className="flex items-center justify-center gap-2">
                  <CalendarDays size={18} />
                  {formattedDate}
                </p>
              )}
              {event.event_time && (
                <p className="flex items-center justify-center gap-2">
                  <Clock3 size={18} />
                  {event.event_time}
                </p>
              )}
              {event.venue && (
                <p className="flex flex-wrap items-center justify-center gap-2">
                  <MapPin size={18} />
                  {event.map_url ? (
                    <a
                      href={event.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {event.venue}
                    </a>
                  ) : (
                    event.venue
                  )}
                </p>
              )}
            </section>
          )}

          {event.program.length > 0 && (
            <section className="text-center">
              <h2
                className="text-2xl font-semibold"
                style={{ color: theme.accent }}
              >
                Programa
              </h2>
              <div className="mt-5 space-y-4">
                {event.program.map((item, index) => (
                  <div key={`${item.title}-${index}`}>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm opacity-80">{item.time}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {event.gift_info && (
            <section className="text-center">
              <Gift className="mx-auto mb-2" style={{ color: theme.accent }} />
              <p className="whitespace-pre-wrap">{event.gift_info}</p>
            </section>
          )}

          {event.gallery.length > 0 && (
            <section>
              <h2
                className="text-center text-2xl font-semibold"
                style={{ color: theme.accent }}
              >
                Galeria
              </h2>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {event.gallery.map((image, index) => (
                  <a
                    key={image.id}
                    href={mediaUrl(image.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="overflow-hidden rounded-2xl focus:outline-none focus:ring-2"
                    aria-label={`Abrir imagem ${index + 1} da galeria`}
                  >
                    <img
                      src={mediaUrl(image.url)}
                      alt={`Imagem ${index + 1} de ${event.title}`}
                      loading="lazy"
                      className="aspect-square w-full object-cover transition duration-300 hover:scale-105"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}

          {event.rsvp_enabled && (
            <section className="rounded-3xl bg-white/5 p-5 sm:p-7">
              <h2
                className="text-center text-2xl font-semibold"
                style={{ color: theme.accent }}
              >
                Confirme a sua presença
              </h2>
              <form onSubmit={submit} className="mt-5 space-y-4">
                <label className="block text-sm font-medium">
                  O seu nome
                  <input
                    required
                    maxLength={120}
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/20 bg-black/10 px-4 py-3 outline-none focus:ring-2"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Vai participar?
                  <select
                    value={attending}
                    onChange={(e) => setAttending(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/20 bg-black/10 px-4 py-3 outline-none"
                  >
                    <option value="yes">Sim, estarei presente</option>
                    <option value="no">Não poderei participar</option>
                  </select>
                </label>
                {attending === "yes" && (
                  <label className="block text-sm font-medium">
                    Número de pessoas
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={partySize}
                      onChange={(e) => setPartySize(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-white/20 bg-black/10 px-4 py-3 outline-none"
                    />
                  </label>
                )}
                <label className="block text-sm font-medium">
                  Contacto (opcional)
                  <input
                    maxLength={120}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/20 bg-black/10 px-4 py-3 outline-none"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Mensagem (opcional)
                  <textarea
                    maxLength={500}
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/20 bg-black/10 px-4 py-3 outline-none"
                  />
                </label>
                {error && (
                  <p role="alert" className="text-sm text-red-300">
                    {error}
                  </p>
                )}
                {feedback && (
                  <p
                    role="status"
                    className="text-sm"
                    style={{ color: theme.accent }}
                  >
                    {feedback}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sending}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3 font-semibold text-black disabled:opacity-50"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Send size={16} />
                  {sending ? "A enviar…" : "Enviar confirmação"}
                </button>
              </form>
            </section>
          )}
        </div>
      </article>
      <p className="mt-6 text-center text-xs opacity-70">
        Convite digital · {event.hosts}
      </p>
    </main>
  );
}

function Centered({ text }: { text: string }) {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="text-muted-foreground">{text}</p>
        <Link to="/" className="mt-4 inline-block text-primary underline">
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
