"use client";

export function HuphChristmasLogo({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="HUPH Christmas Logo"
    >
      {/* Glowing circular crest */}
      <circle
        cx="40"
        cy="46"
        r="27"
        fill="url(#huphGrad)"
        stroke="#38BDF8"
        strokeWidth="2.5"
      />
      {/* Medical + Data cross/spark */}
      <rect x="35" y="32" width="10" height="28" rx="3" fill="#F8FAFC" />
      <rect x="26" y="41" width="28" height="10" rx="3" fill="#F8FAFC" />
      <circle cx="40" cy="46" r="3.5" fill="#38BDF8" />

      {/* Santa Hat perched on top */}
      <path
        d="M19 30C22 14 42 7 58 17C61 19 63 23 64 27L52 24C44 21 31 23 19 30Z"
        fill="#DC2626"
      />
      <rect
        x="15"
        y="26"
        width="43"
        height="8"
        rx="4"
        transform="rotate(-7 15 26)"
        fill="#F8FAFC"
      />
      <circle cx="65" cy="27" r="5.5" fill="#F8FAFC" />
      <defs>
        <linearGradient id="huphGrad" x1="15" y1="20" x2="65" y2="72" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0EA5E9" />
          <stop offset="1" stopColor="#0F172A" />
        </linearGradient>
      </defs>
    </svg>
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
