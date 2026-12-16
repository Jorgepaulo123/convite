import { createFileRoute, Link } from "@tanstack/react-router";
import { Cake, GraduationCap, Heart, Sparkles } from "lucide-react";
import { shareMetaTags } from "@/lib/site-meta";

export const Route = createFileRoute("/")({
  head: () => ({ meta: shareMetaTags() }),
  component: HomePage,
});

const eventTypes = [
  {
    title: "Casamento",
    icon: Heart,
    description: "Celebre o vosso dia com um convite feito à vossa medida.",
  },
  {
    title: "Graduação",
    icon: GraduationCap,
    description: "Partilhe esta conquista com família e amigos.",
  },
  {
    title: "Aniversário",
    icon: Cake,
    description: "Convide as pessoas especiais para celebrar consigo.",
  },
];

function HomePage() {
  return (
    <main className="min-h-screen bg-background px-5 py-16 text-foreground">
      <div className="mx-auto max-w-5xl">
        <nav className="mb-10 flex justify-end">
          <Link
            to="/conta"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Entrar / Criar conta
          </Link>
        </nav>
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
            <Sparkles />
          </div>
          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.3em] text-primary">
            Convites digitais
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-6xl">
            O seu evento merece um convite especial
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
            Crie um convite para casamento, graduação ou aniversário.
            Personalize os detalhes, partilhe o link e receba confirmações de
            presença.
          </p>
          <Link
            to="/criar"
            className="bg-gold-gradient mt-8 inline-flex rounded-full px-8 py-4 font-semibold text-primary-foreground shadow-gold transition hover:scale-[1.02]"
          >
            Criar o meu convite
          </Link>
        </div>

        <section
          className="mt-16 grid gap-5 md:grid-cols-3"
          aria-label="Tipos de evento"
        >
          {eventTypes.map(({ title, icon: Icon, description }) => (
            <article key={title} className="glass rounded-3xl p-7 text-center">
              <Icon className="mx-auto text-primary" size={30} />
              <h2 className="mt-4 text-xl font-semibold">{title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {description}
              </p>
            </article>
          ))}
        </section>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          Sem painel administrativo: os seus convites ficam guardados na sua
          conta.
        </p>
      </div>
    </main>
  );
}
