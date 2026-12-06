import { brandIcon } from "@/lib/brand-icon";

// 홈 화면·앱 아이콘 그림 (모두 같은 디자인: 와인색 바탕 + 세리프 R + 브라스 테두리)
//  /pwa-icon/192 · /pwa-icon/512 · /pwa-icon/maskable  — 웹 홈 화면 아이콘(manifest)
//  /pwa-icon/app-icon     — 스토어 앱 아이콘 원본 1024 (아이폰·Play 스토어)
//  /pwa-icon/app-fg       — 안드로이드 앱 아이콘 앞면(바탕 없음, 가운데 안전 영역 안)
//  /pwa-icon/app-splash   — 앱 시작 화면 원본 2732 (와인색 바탕 가운데 작은 로고)
type Spec = { px: number; safe?: boolean; padRatio?: number; transparent?: boolean };
const SIZES: Record<string, Spec> = {
  "192": { px: 192 },
  "512": { px: 512 },
  maskable: { px: 512, safe: true },
  "app-icon": { px: 1024 },
  "app-fg": { px: 1024, padRatio: 0.24, transparent: true },
  "app-splash": { px: 2732, padRatio: 0.39 },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const spec = SIZES[size];
  if (!spec) return new Response("Not found", { status: 404 });
  return brandIcon(spec.px, { safe: spec.safe, padRatio: spec.padRatio, transparent: spec.transparent });
}
