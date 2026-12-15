import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  createInvitation,
  fetchInvitation,
  fetchInvitationRsvps,
  type InvitationEventInput,
  type InvitationTheme,
  type InvitationEventType,
  updateInvitation,
  uploadInvitationImage,
} from "@/lib/api";

type Search = { slug?: string | undefined };

export const Route = createFileRoute("/criar")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    slug: typeof search["slug"] === "string" ? search["slug"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Criar convite digital" }] }),
  component: CreateInvitationPage,
});

const emptyForm: InvitationEventInput = {
  event_type: "wedding",
  title: "",
  hosts: "",
  event_date: "",
  event_time: "",
  venue: "",
  map_url: "",
  description: "",
  theme: "gold",
  hero_image: null,
  program: [],
  gift_info: "",
  rsvp_enabled: true,
};

const eventLabels: Record<InvitationEventType, string> = {
  wedding: "Casamento",
  graduation: "Graduação",
  birthday: "Aniversário",
};

const themeLabels: Record<InvitationTheme, string> = {
  gold: "Dourado",
  rose: "Romântico",
  blue: "Azul",
};

const themePreview = {
  gold: { background: "#111827", accent: "#d8b15a", tint: "#f6e8c2" },
  rose: { background: "#321d27", accent: "#e7a4ad", tint: "#fae5e8" },
  blue: { background: "#14243a", accent: "#89b9e8", tint: "#e0efff" },
};

function CreateInvitationPage() {
  const { slug } = Route.useSearch();
  const navigate = useNavigate();
  const [form, setForm] = useState<InvitationEventInput>(emptyForm);
  const [editKey, setEditKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [createdKey, setCreatedKey] = useState("");
  const [programText, setProgramText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [keyReady, setKeyReady] = useState(false);

  const eventQuery = useQuery({
    queryKey: ["invitation", slug],
    queryFn: () => fetchInvitation(slug!),
    enabled: !!slug,
  });
  const rsvpQuery = useQuery({
    queryKey: ["invitation-rsvps", slug],
    queryFn: () => fetchInvitationRsvps(slug!, editKey),
    enabled: !!slug && !!editKey,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!slug) {
      setEditKey("");
      setKeyReady(true);
      return;
    }
    const storedKey =
      window.localStorage.getItem(`invitation-edit:${slug}`) ?? "";
    setEditKey(storedKey);
    setKeyInput(storedKey);
    setKeyReady(true);
  }, [slug]);

  useEffect(() => {
    if (!eventQuery.data) return;
    const { slug: _slug, ...event } = eventQuery.data;
    setForm(event);
    setProgramText(
      event.program.map((item) => `${item.title} | ${item.time}`).join("\n"),
    );
  }, [eventQuery.data]);

  const shareUrl = useMemo(
    () =>
      slug
        ? `${typeof window === "undefined" ? "" : window.location.origin}/e/${slug}`
        : "",
    [slug],
  );

  const updateField = <K extends keyof InvitationEventInput>(
    key: K,
    value: InvitationEventInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const parsedProgram = () =>
    programText.split("\n").flatMap((line) => {
      const separator = line.indexOf("|");
      if (separator < 0) return [];
      const title = line.slice(0, separator).trim();
      const time = line.slice(separator + 1).trim();
      return title && time ? [{ title, time }] : [];
    });

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const input = {
      ...form,
      program: parsedProgram(),
      event_date: form.event_date || null,
      event_time: form.event_time || null,
      venue: form.venue || null,
      map_url: form.map_url || null,
      description: form.description || null,
      gift_info: form.gift_info || null,
    };
    try {
      if (slug) {
        if (!editKey) {
          setError(
            "Introduza a chave privada de edição para guardar alterações.",
          );
          return;
        }
        await updateInvitation(slug, editKey, input);
        window.localStorage.setItem(`invitation-edit:${slug}`, editKey);
        setNotice("Convite atualizado com sucesso.");
      } else {
        const created = await createInvitation(input);
        window.localStorage.setItem(
          `invitation-edit:${created.slug}`,
          created.edit_key,
        );
        setEditKey(created.edit_key);
        setKeyInput(created.edit_key);
        setCreatedKey(created.edit_key);
        await navigate({ to: "/criar", search: { slug: created.slug } });
        setNotice("Convite criado e publicado.");
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível guardar o convite.",
      );
    } finally {
      setSaving(false);
    }
  };

  const accessEditor = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!slug || !keyInput.trim()) return;
    const value = keyInput.trim();
    window.localStorage.setItem(`invitation-edit:${slug}`, value);
    setEditKey(value);
    setError("");
  };

  const uploadImage = async (file?: File) => {
    if (!file || !slug || !editKey) return;
    setUploading(true);
    setError("");
    try {
      const updated = await uploadInvitationImage(slug, editKey, file);
      setForm((current) => ({ ...current, hero_image: updated.hero_image }));
      await eventQuery.refetch();
      setNotice("Imagem carregada.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível carregar a imagem.",
      );
    } finally {
      setUploading(false);
    }
  };

  const rsvpRows = rsvpQuery.data ?? [];

  if (slug && eventQuery.isLoading) {
    return <CenteredMessage text="A carregar o convite…" />;
  }
  if (slug && eventQuery.isError) {
    return <CenteredMessage text="Este convite não foi encontrado." />;
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-foreground outline-none focus:ring-2 focus:ring-ring";

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="text-sm text-primary hover:underline">
          ← Início
        </Link>
        <header className="my-7">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
            {slug ? "Editar convite" : "Criador de convites"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            {slug ? "Configure o seu evento" : "Vamos criar o seu convite"}
          </h1>
          <p className="mt-3 text-muted-foreground">
            Escolha o tipo de evento, personalize os detalhes e partilhe o link
            com os seus convidados.
          </p>
        </header>

        <section
          className="mb-7 overflow-hidden rounded-3xl p-8 text-center shadow-lg"
          style={{
            background: `radial-gradient(circle at 50% 10%, ${themePreview[form.theme].accent}55, transparent 55%), ${themePreview[form.theme].background}`,
            color: themePreview[form.theme].tint,
          }}
          aria-label="Pré-visualização do convite"
        >
          <p
            className="text-xs font-semibold uppercase tracking-[0.25em]"
            style={{ color: themePreview[form.theme].accent }}
          >
            {eventLabels[form.event_type]} · {form.hosts || "Quem celebra"}
          </p>
          <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">
            {form.title || "O seu evento especial"}
          </h2>
          <p className="mt-3">
            {[form.event_date, form.event_time, form.venue]
              .filter(Boolean)
              .join(" · ") || "Data e local do evento"}
          </p>
          {form.description && (
            <p className="mx-auto mt-5 max-w-xl whitespace-pre-wrap">
              {form.description}
            </p>
          )}
        </section>

        {slug && keyReady && !editKey ? (
          <form onSubmit={accessEditor} className="glass mb-6 rounded-2xl p-5">
            <label className="font-medium" htmlFor="edit-key">
              Chave privada de edição
            </label>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                id="edit-key"
                required
                value={keyInput}
                onChange={(event) => setKeyInput(event.target.value)}
                className={inputClass}
                placeholder="Cole aqui a chave guardada ao criar o convite"
              />
              <button className="rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground">
                Aceder
              </button>
            </div>
          </form>
        ) : null}

        {slug && editKey && (
          <div className="glass mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <p className="text-sm">
              O seu convite está publicado. O link público é:
            </p>
            <Link
              to="/e/$slug"
              params={{ slug }}
              className="font-semibold text-primary underline"
            >
              Abrir convite
            </Link>
          </div>
        )}

        {createdKey && (
          <div className="mb-6 rounded-2xl border border-primary/30 bg-primary/5 p-5">
            <h2 className="font-semibold">
              Guarde a sua chave privada de edição
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ela permite editar o convite noutro dispositivo. Não a partilhe
              com os convidados.
            </p>
            <code className="mt-3 block break-all rounded-lg bg-background p-3 text-sm">
              {createdKey}
            </code>
            <button
              type="button"
              className="mt-3 rounded-full border border-input px-4 py-2 text-sm"
              onClick={() => void navigator.clipboard.writeText(createdKey)}
            >
              Copiar chave
            </button>
          </div>
        )}

        {slug && editKey && (
          <div className="glass mb-6 rounded-2xl p-4">
            <p className="text-sm font-semibold">
              Link para partilhar com os convidados
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <code className="min-w-0 flex-1 break-all text-sm">
                {shareUrl}
              </code>
              <button
                type="button"
                className="rounded-full border border-input px-4 py-2 text-sm"
                onClick={() => void navigator.clipboard.writeText(shareUrl)}
              >
                Copiar link
              </button>
            </div>
          </div>
        )}

        {slug && editKey && (
          <section className="glass mb-6 rounded-2xl p-5">
            <h2 className="text-lg font-semibold">Confirmações de presença</h2>
            {rsvpQuery.isLoading ? (
              <p className="mt-2 text-sm text-muted-foreground">
                A carregar respostas…
              </p>
            ) : rsvpQuery.isError ? (
              <p role="alert" className="mt-2 text-sm text-destructive">
                Não foi possível carregar as confirmações.
              </p>
            ) : rsvpRows.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Ainda não recebeu respostas.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted-foreground">
                  {rsvpRows.filter((response) => response.attending).length}{" "}
                  respostas afirmativas ·{" "}
                  {rsvpRows
                    .filter((response) => response.attending)
                    .reduce(
                      (total, response) => total + response.party_size,
                      0,
                    )}{" "}
                  pessoas
                </p>
                <ul className="mt-4 divide-y divide-border">
                  {rsvpRows.map((response) => (
                    <li
                      key={response.id}
                      className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                    >
                      <span>
                        <strong>{response.guest_name}</strong>
                        {response.contact && (
                          <span className="ml-2 text-muted-foreground">
                            {response.contact}
                          </span>
                        )}
                      </span>
                      <span
                        className={
                          response.attending
                            ? "text-primary"
                            : "text-muted-foreground"
                        }
                      >
                        {response.attending
                          ? `Presente · ${response.party_size}`
                          : "Não poderá ir"}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        <form
          onSubmit={save}
          className="glass space-y-6 rounded-3xl p-5 sm:p-8"
        >
          <fieldset
            disabled={!!slug && !editKey}
            className="space-y-6 disabled:opacity-50"
          >
            <label className="block font-medium">
              Tipo de evento
              <select
                value={form.event_type}
                onChange={(event) =>
                  updateField(
                    "event_type",
                    event.target.value as InvitationEventType,
                  )
                }
                className={inputClass}
              >
                {Object.entries(eventLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block font-medium">
                Título do convite
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className={inputClass}
                  placeholder="Ex.: O nosso casamento"
                />
              </label>
              <label className="block font-medium">
                Nome(s) de quem celebra
                <input
                  required
                  maxLength={200}
                  value={form.hosts}
                  onChange={(e) => updateField("hosts", e.target.value)}
                  className={inputClass}
                  placeholder="Ex.: Ana e Paulo"
                />
              </label>
              <label className="block font-medium">
                Data
                <input
                  type="date"
                  value={form.event_date ?? ""}
                  onChange={(e) => updateField("event_date", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block font-medium">
                Hora
                <input
                  type="time"
                  value={form.event_time ?? ""}
                  onChange={(e) => updateField("event_time", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block font-medium">
                Local
                <input
                  maxLength={200}
                  value={form.venue ?? ""}
                  onChange={(e) => updateField("venue", e.target.value)}
                  className={inputClass}
                  placeholder="Nome do espaço ou endereço"
                />
              </label>
              <label className="block font-medium">
                Link do mapa (opcional)
                <input
                  type="url"
                  maxLength={1000}
                  value={form.map_url ?? ""}
                  onChange={(e) => updateField("map_url", e.target.value)}
                  className={inputClass}
                  placeholder="https://maps.google.com/..."
                />
              </label>
            </div>

            <label className="block font-medium">
              Mensagem para os convidados
              <textarea
                maxLength={2000}
                rows={3}
                value={form.description ?? ""}
                onChange={(e) => updateField("description", e.target.value)}
                className={inputClass}
                placeholder="Escreva uma mensagem especial."
              />
            </label>

            <label className="block font-medium">
              Programa (uma linha por momento, no formato “Momento | Hora”)
              <textarea
                rows={3}
                value={programText}
                onChange={(e) => setProgramText(e.target.value)}
                className={inputClass}
                placeholder={"Cerimónia | 16:00\nJantar | 19:00"}
              />
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block font-medium">
                Tema visual
                <select
                  value={form.theme}
                  onChange={(event) =>
                    updateField("theme", event.target.value as InvitationTheme)
                  }
                  className={inputClass}
                >
                  {Object.entries(themeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block font-medium">
                Informação sobre presentes (opcional)
                <input
                  maxLength={2000}
                  value={form.gift_info ?? ""}
                  onChange={(e) => updateField("gift_info", e.target.value)}
                  className={inputClass}
                  placeholder="Ex.: A vossa presença é o melhor presente."
                />
              </label>
            </div>

            {slug && editKey && (
              <label className="block font-medium">
                Imagem de capa
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploading}
                  onChange={(event) =>
                    void uploadImage(event.target.files?.[0])
                  }
                  className={inputClass}
                />
                {uploading && (
                  <span className="mt-2 block text-sm text-muted-foreground">
                    A carregar imagem…
                  </span>
                )}
                {form.hero_image && (
                  <img
                    src={form.hero_image}
                    alt="Pré-visualização da capa"
                    className="mt-3 max-h-56 rounded-2xl object-cover"
                  />
                )}
              </label>
            )}

            <label className="flex items-center gap-3 font-medium">
              <input
                type="checkbox"
                checked={form.rsvp_enabled}
                onChange={(e) => updateField("rsvp_enabled", e.target.checked)}
              />
              Permitir confirmação de presença
            </label>
          </fieldset>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-primary">
              {notice}
            </p>
          )}
          {!(slug && !editKey) && (
            <button
              type="submit"
              disabled={saving}
              className="bg-gold-gradient w-full rounded-full py-4 font-semibold text-primary-foreground shadow-gold disabled:opacity-50"
            >
              {saving
                ? "A guardar…"
                : slug
                  ? "Guardar alterações"
                  : "Criar e publicar convite"}
            </button>
          )}
        </form>
      </div>
    </main>
  );
}

function CenteredMessage({ text }: { text: string }) {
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
