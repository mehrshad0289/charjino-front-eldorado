import NotFoundScreen from "../../../components/seo/not-found-screen";
import { notFoundMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = notFoundMetadata({
  title: "صفحه پیدا نشد | شارژینو",
  description: "این گیفت کارت در شارژینو پیدا نشد. از فروشگاه یا دسته‌ها ادامه بده.",
});

export default function GiftCardNotFound() {
  return (
    <NotFoundScreen
      title="صفحه پیدا نشد"
      text="این گیفت کارت در شارژینو وجود ندارد. از خانه یا فروشگاه ادامه بده."
    />
  );
}
