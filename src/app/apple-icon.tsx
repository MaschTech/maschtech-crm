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
          background:
            "radial-gradient(circle at 50% 15%, rgba(16,185,129,0.28), transparent 62%), linear-gradient(145deg, #18181D 0%, #09090B 100%)",
          borderRadius: "40px",
          border: "3px solid rgba(255,255,255,0.12)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 26,
            right: 26,
            width: 16,
            height: 16,
            borderRadius: "9999px",
            background: "#10B981",
            boxShadow: "0 0 18px rgba(16,185,129,0.75)",
          }}
        />
        <svg
          width="116"
          height="116"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 48V18C12 16.9 12.9 16 14 16H17.5C18.5 16 19.3 16.6 19.8 17.5L22.5 22.8V48C22.5 49.1 21.6 50 20.5 50H14C12.9 50 12 49.1 12 48Z"
            fill="#FAFAFA"
          />
          <path
            d="M41.5 22.8L44.2 17.5C44.7 16.6 45.5 16 46.5 16H50C51.1 16 52 16.9 52 18V48C52 49.1 51.1 50 50 50H43.5C42.4 50 41.5 49.1 41.5 48V22.8Z"
            fill="#FAFAFA"
          />
          <path
            d="M18.6 16.9L32 37.2L45.4 16.9C45.9 16.1 46.9 16 47.6 16.5L49.8 18C50.5 18.5 50.6 19.5 50.1 20.2L34.7 42.8C33.4 44.7 30.6 44.7 29.3 42.8L13.9 20.2C13.4 19.5 13.5 18.5 14.2 18L16.4 16.5C17.1 16 18.1 16.1 18.6 16.9Z"
            fill="#10B981"
          />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
