import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { ApiError, fetchCurrentAccount, logoutAccount } from "@/lib/api";
import { clearAccountToken, getAccountToken } from "@/lib/account-auth";

export function AccountNavigation({
  onSignedOut,
}: {
  onSignedOut?: () => void;
}) {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setHasToken(Boolean(getAccountToken()));
    setReady(true);
    const syncSession = () => {
      const signedIn = Boolean(getAccountToken());
      setHasToken(signedIn);
      if (!signedIn) {
        queryClient.removeQueries({ queryKey: ["account-current"] });
        queryClient.removeQueries({ queryKey: ["account-events"] });
      }
    };
    window.addEventListener("storage", syncSession);
    return () => window.removeEventListener("storage", syncSession);
  }, [queryClient]);

  const accountQuery = useQuery({
    queryKey: ["account-current"],
    queryFn: fetchCurrentAccount,
    enabled: ready && hasToken,
    retry: false,
  });

  useEffect(() => {
    if (
      accountQuery.error instanceof ApiError &&
      accountQuery.error.status === 401
    ) {
      clearAccountToken();
      setHasToken(false);
    }
  }, [accountQuery.error]);

  const signOut = async () => {
    setError("");
    try {
      await logoutAccount();
      setHasToken(false);
      setOpen(false);
      queryClient.removeQueries({ queryKey: ["account-current"] });
      queryClient.removeQueries({ queryKey: ["account-events"] });
      onSignedOut?.();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível terminar a sessão.",
      );
    }
  };

  if (!ready) return <div aria-hidden="true" className="h-10 w-10" />;

  if (!hasToken) {
    return (
      <Link
        to="/conta"
        className="text-sm font-semibold text-primary hover:underline"
      >
        Entrar / Criar conta
      </Link>
    );
  }

  return (
    <nav
      className="relative flex items-center gap-3"
      aria-label="Menu da conta"
    >
      {accountQuery.data && (
        <span className="hidden text-sm font-medium sm:inline">
          Olá, {accountQuery.data.display_name}
        </span>
      )}
      <button
        type="button"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((current) => !current)}
        className="grid h-10 w-10 place-items-center rounded-full border border-input bg-card text-foreground transition hover:border-primary hover:text-primary"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && (
        <div
          id="account-menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-border bg-card p-2 text-left text-foreground shadow-xl"
        >
          <div className="border-b border-border px-3 py-3">
            <p className="font-semibold">
              {accountQuery.data?.display_name ?? "A minha conta"}
            </p>
            {accountQuery.data?.email && (
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {accountQuery.data.email}
              </p>
            )}
          </div>
          <div className="py-1">
            <Link
              to="/conta"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm hover:bg-accent"
            >
              Painel principal
            </Link>
            <Link
              to="/criar"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm hover:bg-accent"
            >
              Criar convite
            </Link>
            <a
              href="/#tipos-evento"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm hover:bg-accent"
            >
              Tipos de eventos
            </a>
            <a
              href="/conta#meus-convites"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm hover:bg-accent"
            >
              Os meus convites
            </a>
            <a
              href="/conta#meus-convites"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm hover:bg-accent"
            >
              Gerir confirmações e galeria
            </a>
            <a
              href="/conta#perfil"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm hover:bg-accent"
            >
              Perfil da conta
            </a>
          </div>
          {error && (
            <p role="alert" className="px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-xl border-t border-border px-3 py-3 text-left text-sm text-destructive hover:bg-accent"
          >
            <LogOut size={16} />
            Terminar sessão
          </button>
        </div>
      )}
    </nav>
  );
}
