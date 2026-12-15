"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, CameraOff, X } from "lucide-react";
import { playCorrectSound } from "@frontend/lib/sound";

interface QrCameraScannerProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

function extractHuphCode(raw: string): string {
  const cleaned = raw.trim();
  const match = cleaned
    .toUpperCase()
    .match(/\bHUPH-[A-Z0-9]{3,5}-[A-Z0-9]{3,5}\b/);
  if (match) return match[0];
  return cleaned;
}

export default function QrCameraScanner({
  onScan,
  onClose,
}: QrCameraScannerProps) {
  const rawId = useId().replace(/:/g, "");
  const readerId = `huph-qr-reader-${rawId}`;
  const [status, setStatus] = useState<"starting" | "scanning" | "error">(
    "starting"
  );
  const [errorMsg, setErrorMsg] = useState("");
  const handledRef = useRef(false);

  useEffect(() => {
    let active = true;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;

    async function startScanner() {
      try {
        const mod = await import("html5-qrcode");
        if (!active) return;

        scanner = new mod.Html5Qrcode(readerId);
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1,
          },
          (decodedText) => {
            if (!active || handledRef.current) return;
            handledRef.current = true;
            const extracted = extractHuphCode(decodedText);
            playCorrectSound(true);
            scanner
              ?.stop()
              .catch(() => {})
              .finally(() => {
                onScan(extracted);
              });
          },
          () => {
            // ignore continuous frame decode misses
          }
        );

        if (active) {
          setStatus("scanning");
        }
      } catch (err) {
        if (!active) return;
        setStatus("error");
        const msg =
          err instanceof Error
            ? err.message
            : "Không thể truy cập camera.";
        setErrorMsg(
          msg.toLowerCase().includes("permission") ||
            msg.toLowerCase().includes("notallowed")
            ? "Trình duyệt chưa được cấp quyền Camera. Hãy bấm 'Cho phép' quyền Camera rồi thử lại!"
            : `Không mở được Camera (${msg}). Hãy dùng kết nối HTTPS hoặc localhost và đảm bảo thiết bị có camera.`
        );
      }
    }

    startScanner();

    return () => {
      active = false;
      if (scanner) {
        try {
          if (scanner.isScanning) {
            scanner.stop().catch(() => {});
          }
          scanner.clear();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, [readerId, onScan]);

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-sky-400/50 bg-slate-950/95 p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
          <Camera className="h-4 w-4" />
          <span>
            {status === "starting"
              ? "Đang khởi động camera sau..."
              : status === "scanning"
              ? "Đưa mã QR sinh viên vào khung vuông để tự động nhận diện"
              : "Không mở được camera"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" /> Đóng camera
        </button>
      </div>

      {status === "error" ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-400/35 bg-red-500/10 p-6 text-center text-xs text-red-200">
          <CameraOff className="mb-2 h-8 w-8 text-red-400" />
          <p className="max-w-md leading-relaxed">{errorMsg}</p>
        </div>
      ) : (
        <div className="mx-auto max-w-xs overflow-hidden rounded-xl border border-slate-700 bg-black">
          <div id={readerId} className="w-full" />
        </div>
      )}
    </div>
  );
}
