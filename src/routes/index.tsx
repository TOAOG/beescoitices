import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { CinematicIntro } from "@/components/CinematicIntro";
import { IllustratedHouseExperience } from "@/components/IllustratedHouseExperience";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { buildWhatsappUrl, useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Beescoitices — uma casa de sabores 🐝" },
      {
        name: "description",
        content: "Entre na casa Beescoitices: doces e salgados artesanais feitos com carinho.",
      },
      { property: "og:title", content: "Beescoitices — uma casa de sabores" },
      {
        property: "og:description",
        content: "Uma visita ilustrada por receitas, histórias e delícias artesanais.",
      },
    ],
  }),
  component: IndexRoute,
});

function IndexRoute() {
  return (
    <I18nProvider>
      <Index />
    </I18nProvider>
  );
}

function Index() {
  const content = useSiteContent();
  const { t } = useI18n();
  const whatsappUrl = buildWhatsappUrl(content.whatsappNumber, content.whatsappMessage);

  return (
    <div className="min-h-screen">
      <CinematicIntro />
      <IllustratedHouseExperience content={content} whatsappUrl={whatsappUrl} t={t} />
    </div>
  );
}
