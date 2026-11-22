import NotFoundScreen from "../../../components/seo/not-found-screen";
import { notFoundMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = notFoundMetadata({
  title: "دسته پیدا نشد | شارژینو",
  description: "این دسته در شارژینو پیدا نشد. از فروشگاه ادامه بده.",
});

export default function ShopCategoryNotFound() {
  return (
    <NotFoundScreen
      title="دسته پیدا نشد"
      text="این دسته در شارژینو وجود ندارد. از خانه یا فروشگاه ادامه بده."
    />
  );
}
