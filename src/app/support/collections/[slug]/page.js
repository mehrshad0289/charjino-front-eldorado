import { notFound } from "next/navigation";
import HelpCenterCollection from "../../../../components/eldorado/HelpCenterCollection";
import { getCollection, getParentCollection, listCollectionSlugs } from "../../../../components/eldorado/data/helpIndex";

export const instant = false;

export function generateStaticParams() {
  return listCollectionSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const collection = getCollection(slug);
  if (!collection) return { title: "مرکز راهنما" };
  return {
    title: `${collection.title} | مرکز راهنما`,
    description: collection.summary,
  };
}

export default async function SupportCollectionPage({ params }) {
  const { slug } = await params;
  const collection = getCollection(slug);
  if (!collection) notFound();
  return <HelpCenterCollection collection={collection} parent={getParentCollection(slug)} />;
}
