import { notFound } from "next/navigation";
import HelpCenterArticle from "../../../../components/eldorado/HelpCenterArticle";
import { listArticleSlugs } from "../../../../components/eldorado/data/helpIndex";
import { getArticle } from "../../../../components/eldorado/data/helpContent";

export const instant = false;

export function generateStaticParams() {
  return listArticleSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return { title: "مرکز راهنما" };
  return {
    title: `${article.title} | مرکز راهنما`,
    description: article.description || article.summary || article.title,
  };
}

export default async function SupportArticlePage({ params }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();
  return <HelpCenterArticle article={article} />;
}
