import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0E1117",
          borderRadius: "40px",
          border: "3px solid rgba(129,140,248,0.28)",
        }}
      >
        <svg
          width="116"
          height="116"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M12 50V17L21 23V50H12Z" fill="#EDF1F8" />
          <path d="M43 23L52 17V50H43V23Z" fill="#818CF8" />
          <path d="M12 17L32 30.5L52 17L47.5 13.5L32 24L16.5 13.5L12 17Z" fill="#EDF1F8" />
          <path d="M21 30.5L32 38L43 30.5V38L32 45.5L21 38V30.5Z" fill="#818CF8" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
