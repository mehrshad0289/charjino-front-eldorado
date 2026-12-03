import { connection } from "next/server";
import { getSessionUser } from "@/actions/auth.actions";
import ContactUsPage from "../../components/eldorado/ContactUsPage";
import JsonLd from "../../components/seo/json-ld";
import { breadcrumbJsonLd, contactOrganizationJsonLd } from "@/lib/json-ld";
import { buildMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = buildMetadata({
  title: "تماس با ما — شارژینو",
  description:
    "اطلاعات تماس شارژینو مطابق اینماد: تلفن 09361240289، ایمیل mehrshad02899@gmail.com، شیراز، ساعت پاسخگویی 09:00 الی 21:00.",
  path: "/contact-us",
});

export default async function ContactUsRoute() {
  await connection();
  const user = await getSessionUser();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "خانه", path: "/" }, { name: "تماس با ما", path: "/contact-us" }])} />
      <JsonLd data={contactOrganizationJsonLd()} />
      <ContactUsPage user={user} />
    </>
  );
}
