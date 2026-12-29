"use client";

import ComingSoon from "@/components/ComingSoon";
import { useTranslation } from "react-i18next";

export default function CommunityUsPage() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";

  return (
    <div className="min-h-screen pt-20 bg-transparent text-ink-primary">
      <ComingSoon
        title={isVi ? "Cộng đồng Kỹ thuật." : "Engineering Community."}
        description={
          isVi
            ? "Không gian chia sẻ ghi chép kiến trúc, mã nguồn mở và các bài viết kỹ thuật sẽ sớm được mở cửa."
            : "A curated space for architecture notes, open-source releases, and engineering write-ups is launching soon."
        }
        backUrl="/"
      />
    </div>
  );
}