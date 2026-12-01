import { brandIcon } from "@/lib/brand-icon";

// 안드로이드 홈 화면 아이콘 (manifest 에서 사용)
//  /pwa-icon/192 · /pwa-icon/512 · /pwa-icon/maskable (가장자리 여백 있는 버전)
const SIZES: Record<string, { px: number; safe: boolean }> = {
  "192": { px: 192, safe: false },
  "512": { px: 512, safe: false },
  maskable: { px: 512, safe: true },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const spec = SIZES[size];
  if (!spec) return new Response("Not found", { status: 404 });
  return brandIcon(spec.px, { safe: spec.safe });
}
