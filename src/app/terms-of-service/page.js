import TermsOfServiceDoc from "../../components/eldorado/TermsOfServiceDoc";
import JsonLd from "../../components/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/json-ld";
import { buildMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildMetadata({
  title: "قوانین و مقررات — شارژینو",
  description: "قوانین و مقررات فروشگاه اینترنتی شارژینو.",
  path: "/terms-of-service",
});

export default function TermsOfServicePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", path: "/" },
          { name: "قوانین و مقررات", path: "/terms-of-service" },
        ])}
      />
      <TermsOfServiceDoc />
    </>
  );
}
