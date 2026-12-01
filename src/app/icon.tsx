import { brandIcon } from "@/lib/brand-icon";

// 브라우저 탭 아이콘
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return brandIcon(64, { rounded: true });
}
