"use client";

export function HuphChristmasLogo({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      aria-label="Logo Trường Đại học Y tế Công cộng (HUPH)"
    >
      {/* Official HUPH circular emblem on crisp white badge */}
      <div className="h-full w-full overflow-hidden rounded-full bg-white p-[2px] ring-2 ring-emerald-400/75 shadow-[0_0_16px_rgba(16,185,129,0.35)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/huph-logo.webp"
          alt="Logo Trường Đại học Y tế Công cộng (HUPH)"
          draggable={false}
          className="h-full w-full rounded-full object-contain"
        />
      </div>

      {/* Subtle festive Santa hat accent perched on the top-right rim */}
      <svg
        viewBox="0 0 40 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="pointer-events-none absolute -right-1.5 -top-2 h-[48%] w-[56%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      >
        <path
          d="M6 18C9 7 21 2 32 10C34 11.5 35.5 14 36 17L27 14.5C21 12.5 13 13.5 6 18Z"
          fill="#DC2626"
        />
        <rect
          x="3"
          y="15.5"
          width="25"
          height="5.5"
          rx="2.75"
          transform="rotate(-8 3 15.5)"
          fill="#F8FAFC"
        />
        <circle cx="36" cy="17.5" r="3.6" fill="#F8FAFC" />
      </svg>
    </div>
  );
}

export function DataChristmasTreeIcon({ className = "w-11 h-11" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Cây thông biểu đồ Khoa học dữ liệu"
    >
      {/* Golden star on top */}
      <path
        d="M32 4L34.7 9.8L41 10.6L36.4 15L37.6 21.2L32 18.2L26.4 21.2L27.6 15L23 10.6L29.3 9.8L32 4Z"
        fill="#FBBF24"
      />
      {/* Stylized Bar Chart forming a Christmas Tree */}
      <rect x="29" y="23" width="6" height="31" rx="2.5" fill="#38BDF8" />
      <rect x="20" y="31" width="6" height="23" rx="2.5" fill="#0EA5E9" />
      <rect x="38" y="31" width="6" height="23" rx="2.5" fill="#0EA5E9" />
      <rect x="11" y="40" width="6" height="14" rx="2.5" fill="#0284C7" />
      <rect x="47" y="40" width="6" height="14" rx="2.5" fill="#0284C7" />
      {/* Base */}
      <rect x="26" y="55" width="12" height="5" rx="2" fill="#FBBF24" />
      {/* Glowing data nodes */}
      <circle cx="14" cy="37" r="2.2" fill="#F8FAFC" />
      <circle cx="23" cy="28" r="2.2" fill="#F8FAFC" />
      <circle cx="41" cy="28" r="2.2" fill="#F8FAFC" />
      <circle cx="50" cy="37" r="2.2" fill="#F8FAFC" />
    </svg>
  );
}
