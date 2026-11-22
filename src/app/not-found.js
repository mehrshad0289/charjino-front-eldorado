import NotFoundScreen from "../components/seo/not-found-screen";
import { notFoundMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = notFoundMetadata();

export default function NotFound() {
  return <NotFoundScreen />;
}
