import HelpCenterHome from "../../components/eldorado/HelpCenterHome";
import { HELP_COPY } from "../../components/eldorado/data/helpIndex";
import JsonLd from "../../components/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/json-ld";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: `مرکز راهنما | شارژینو`,
  description: HELP_COPY.howCanWeHelp,
  path: "/support",
});

export default function SupportHomePage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "خانه", path: "/" }, { name: "مرکز راهنما", path: "/support" }])} />
      <HelpCenterHome />
    </>
  );
}
