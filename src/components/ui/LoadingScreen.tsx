import { BrandWordmark } from "@/components/layout/BrandWordmark";
import Image from "next/image";

export function LoadingScreen() {
  return (
    <div data-page-splash="" role="status">
      <Image src="/icons/gk-192.png" unoptimized loading="eager" width={72} height={72} alt="" />
      <div className="w-52 max-w-full rounded-md dark:bg-white px-3 py-2"><BrandWordmark compact priority /></div>
      <span className="sr-only">पृष्ठ लोड हुँदैछ</span>
    </div>
  );
}
