import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CalendarDays, LogOut, Plus } from "lucide-react";
import {
  fetchAccountEvents,
  fetchCurrentAccount,
  loginAccount,
  logoutAccount,
  registerAccount,
} from "@/lib/api";
import { clearAccountToken, getAccountToken } from "@/lib/account-auth";

type Search = { next?: string | undefined };

export const Route = createFileRoute("/conta")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    next: typeof search["next"] === "string" ? search["next"] : undefined,
  }),
  head: () => ({ meta: [{ title: "A sua conta" }] }),
  component: AccountPage,
});

type FormMode = "login" | "register";

function AccountPage() {
  const { next } = Route.useSearch();
  const queryClient = useQueryClient();
  const [sessionToken, setSessionToken] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [mode, setMode] = useState<FormMode>("register");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSessionToken(getAccountToken() ?? "");
    setSessionReady(true);
  }, []);

  const accountQuery = useQuery({
    queryKey: ["account-current"],
    queryFn: fetchCurrentAccount,
    enabled: sessionReady && !!sessionToken,
    retry: false,
  });

  const eventsQuery = useQuery({
    queryKey: ["account-events"],
    queryFn: fetchAccountEvents,
    enabled: !!accountQuery.data,
  });

  useEffect(() => {
    if (accountQuery.isError) {
      clearAccountToken();
      setSessionToken("");
      queryClient.removeQueries({ queryKey: ["account-events"] });
    }
  }, [accountQuery.isError, queryClient]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const account =
        mode === "register"
          ? await registerAccount({
              display_name: displayName,
              email,
              password,
            })
          : await loginAccount({ email, password });
      setSessionToken(getAccountToken() ?? "");
      setPassword("");
      queryClient.setQueryData(["account-current"], account);
      await queryClient.invalidateQueries({ queryKey: ["account-events"] });
      if (next?.startsWith("/")) {
        const destination = new URL(next, window.location.origin);
        if (destination.origin === window.location.origin) {
          window.location.assign(destination.href);
        }
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível aceder à conta.",
      );
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    setError("");
    try {
      await logoutAccount();
      setSessionToken("");
      queryClient.removeQueries({ queryKey: ["account-current"] });
      queryClient.removeQueries({ queryKey: ["account-events"] });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível terminar a sessão.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (!sessionReady || (sessionToken && accountQuery.isLoading)) {
    return <CenteredMessage text="A carregar a sua conta…" />;
  }

  if (accountQuery.data) {
    const events = eventsQuery.data ?? [];
    return (
      <main className="min-h-screen bg-background px-4 py-10 text-foreground">
        <div className="mx-auto max-w-3xl">
          <Link to="/" className="text-sm text-primary hover:underline">
            ← Início
          </Link>
          <header className="my-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
                A sua conta
              </p>
              <h1 className="mt-2 text-3xl font-semibold">
                Olá, {accountQuery.data.display_name}
              </h1>
              <p className="mt-1 text-muted-foreground">
                {accountQuery.data.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full border border-input px-4 py-2 text-sm disabled:opacity-50"
            >
              <LogOut size={16} />
              Terminar sessão
            </button>
          </header>

          <section className="glass rounded-3xl p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Os meus convites</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Consulte, edite e partilhe os seus eventos.
                </p>
              </div>
              <Link
                to="/criar"
                className="bg-gold-gradient inline-flex items-center gap-2 rounded-full px-5 py-3 font-semibold text-primary-foreground shadow-gold"
              >
                <Plus size={18} />
                Criar convite
              </Link>
            </div>

            {eventsQuery.isLoading ? (
              <p className="mt-8 text-sm text-muted-foreground">
                A carregar convites…
              </p>
            ) : eventsQuery.isError ? (
              <p role="alert" className="mt-8 text-sm text-destructive">
                Não foi possível carregar os seus convites.
              </p>
            ) : events.length === 0 ? (
              <div className="mt-8 rounded-2xl bg-background/70 p-6 text-center">
                <CalendarDays className="mx-auto text-primary" />
                <p className="mt-3 font-medium">
                  Ainda não criou nenhum convite.
                </p>
                <Link
                  to="/criar"
                  className="mt-3 inline-block text-sm text-primary underline"
                >
                  Criar o primeiro convite
                </Link>
              </div>
            ) : (
              <ul className="mt-6 space-y-3">
                {events.map((event) => (
                  <li
                    key={event.slug}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background/70 p-4"
                  >
                    <div>
                      <p className="font-semibold">{event.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {event.event_date ?? "Data por definir"}
                      </p>
                    </div>
                    <div className="flex gap-4 text-sm">
                      <Link
                        to="/e/$slug"
                        params={{ slug: event.slug }}
                        className="text-primary underline"
                      >
                        Ver convite
                      </Link>
                      <Link
                        to="/criar"
                        search={{ slug: event.slug }}
                        className="text-primary underline"
                      >
                        Editar
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {error && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md">
        <Link to="/" className="text-sm text-primary hover:underline">
          ← Início
        </Link>
        <form onSubmit={submit} className="glass mt-5 rounded-3xl p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
            Convites digitais
          </p>
          <h1 className="mt-2 text-3xl font-semibold">
            {mode === "register" ? "Criar conta" : "Iniciar sessão"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Guarde e gira todos os seus convites num só lugar.
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-full bg-background p-1 text-sm">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`rounded-full px-3 py-2 ${mode === "register" ? "bg-primary text-primary-foreground" : ""}`}
            >
              Criar conta
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`rounded-full px-3 py-2 ${mode === "login" ? "bg-primary text-primary-foreground" : ""}`}
            >
              Entrar
            </button>
          </div>

          {mode === "register" && (
            <label className="mt-5 block text-sm font-medium">
              Nome
              <input
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          )}
          <label className="mt-5 block text-sm font-medium">
            Email
            <input
              required
              type="email"
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="mt-5 block text-sm font-medium">
            Palavra-passe
            <input
              required
              type="password"
              minLength={mode === "register" ? 8 : undefined}
              maxLength={128}
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
            />
            {mode === "register" && (
              <span className="mt-1 block text-xs text-muted-foreground">
                Use pelo menos 8 caracteres.
              </span>
            )}
          </label>

          {error && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="bg-gold-gradient mt-6 w-full rounded-full py-3 font-semibold text-primary-foreground shadow-gold disabled:opacity-50"
          >
            {busy
              ? "A processar…"
              : mode === "register"
                ? "Criar conta"
                : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}

function CenteredMessage({ text }: { text: string }) {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <p className="text-muted-foreground">{text}</p>
    </main>
  );
}
