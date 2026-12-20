import { connection } from "next/server";
import { notFound } from "next/navigation";
import CategoryNav from "../../../components/eldorado/CategoryNav";
import Footer from "../../../components/eldorado/Footer";
import ChatBubble from "../../../components/eldorado/ChatBubble";
import PhysicalCartPageClient from "../../../components/eldorado/PhysicalCartPageClient";
import { serverFetch, ApiError } from "../../../lib/server-fetcher";
import { apiPaths } from "../../../lib/api-paths";
import { noIndexMetadata } from "@/lib/seo";

export const instant = false;

export const metadata = noIndexMetadata({
  title: "سبد خرید | شارژینو",
  description: "سبد خرید محصولات فیزیکی شارژینو.",
  path: "/physical/cart",
});

async function assertPhysicalEnabled() {
  try {
    await serverFetch(apiPaths.physicalCategories);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    throw error;
  }
}

export default async function PhysicalCartPage() {
  await connection();
  await assertPhysicalEnabled();

  return (
    <>
      <CategoryNav activeCategory="Physical" />
      <main className="relative">
        <PhysicalCartPageClient />
      </main>
      <Footer />
      <ChatBubble />
    </>
  );
}
