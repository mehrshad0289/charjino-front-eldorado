import NotFoundScreen from "../../../components/seo/not-found-screen";
import { notFoundMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = notFoundMetadata({
  title: "محصول پیدا نشد | شارژینو",
  description: "این محصول در شارژینو پیدا نشد. از فروشگاه یا دسته‌ها ادامه بده.",
});

export default function CatalogProductNotFound() {
  return (
    <NotFoundScreen
      title="محصول پیدا نشد"
      text="این محصول در شارژینو وجود ندارد. از خانه یا فروشگاه ادامه بده."
    />
  );
}
