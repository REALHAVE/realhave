import { ImageResponse } from "next/og";

// 로고와 같은 세리프 "R" (Playfair Display Black). Google Fonts 에서 R 한 글자만 받아옴.
// 받아오지 못하면 기본 글꼴로 그림 (아이콘이 안 나오는 일은 없게)
async function loadSerifR(): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@900&text=R", {
        // 오래된 브라우저인 척하면 woff2 대신 ttf 주소를 줌 (그림 만드는 도구가 ttf만 읽음)
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.30 (KHTML, like Gecko)" },
      })
    ).text();
    const src = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/)?.[1];
    if (!src) return null;
    return await (await fetch(src)).arrayBuffer();
  } catch {
    return null;
  }
}

// 리얼해브 앱 아이콘: 와인색 바탕 + 크림색 세리프 "R" + 브라스 테두리
// safe: 안드로이드 "마스크" 아이콘용 넓은 여백, rounded: 탭 아이콘용 둥근 모서리
// padRatio: 여백 비율 직접 지정(앱 시작 화면처럼 가운데 작게), transparent: 바탕 없이(앱 아이콘 앞면 그림)
export async function brandIcon(
  size: number,
  { safe = false, rounded = false, padRatio, transparent = false }: { safe?: boolean; rounded?: boolean; padRatio?: number; transparent?: boolean } = {},
) {
  const font = await loadSerifR();
  const pad = size * (padRatio ?? (safe ? 0.16 : 0.07)); // 아이폰이 모서리를 깎아도 테두리가 안 잘리게
  const inner = size - pad * 2;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: transparent ? "transparent" : "#4D1437",
          borderRadius: rounded ? size * 0.22 : 0,
        }}
      >
        <div
          style={{
            width: inner,
            height: inner,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "50%",
            border: `${Math.max(1, Math.round(size * 0.03))}px solid #B08D57`,
          }}
        >
          <span
            style={{
              color: "#FFFDF9",
              fontFamily: font ? "Playfair" : undefined,
              fontSize: inner * (font ? 0.66 : 0.58),
              fontWeight: 900,
              lineHeight: 1,
              marginTop: font ? -inner * 0.06 : -inner * 0.03,
            }}
          >
            R
          </span>
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
      fonts: font ? [{ name: "Playfair", data: font, weight: 900, style: "normal" }] : undefined,
    },
  );
}
