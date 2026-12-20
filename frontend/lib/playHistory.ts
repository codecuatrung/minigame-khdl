export interface PlayHistoryItem {
  code: string;
  playerName: string;
  studentId: string;
  majorSlug: string;
  score: number;
  totalQuestions: number;
  createdAt: string;
}

const PLAYER_STORAGE_KEY = "huph_player";
const HISTORY_STORAGE_KEY = "huph_play_history";

const VALID_NAME_RE = /^[\p{L}\s'.-]+$/u;
const VALID_MSV_RE = /^\d{4,20}$/;

export function sanitizePlayerNameInput(raw: string): string {
  // Strip any digit immediately so numbers cannot be entered into full name
  return raw.replace(/[0-9]/g, "");
}

export function sanitizeStudentIdInput(raw: string): string {
  // Strip any non-digit character immediately so letters cannot be entered into Student ID
  return raw.replace(/\D/g, "").slice(0, 20);
}

export function validatePlayerInput(
  playerNameRaw: string,
  studentIdRaw: string
): { ok: true; playerName: string; studentId: string } | { ok: false; error: string } {
  const playerName = playerNameRaw.trim().replace(/\s+/g, " ");
  const studentId = studentIdRaw.trim().replace(/\s+/g, "");

  if (playerName.length < 2 || playerName.length > 80) {
    return {
      ok: false,
      error: "Vui lòng nhập Họ và tên của bạn (từ 2 đến 80 ký tự).",
    };
  }
  if (/\d/.test(playerName) || !VALID_NAME_RE.test(playerName)) {
    return {
      ok: false,
      error: "Họ và tên chỉ được nhập chữ cái và khoảng trắng, không được chứa số.",
    };
  }
  if (!VALID_MSV_RE.test(studentId)) {
    return {
      ok: false,
      error: "Mã sinh viên chỉ được gồm chữ số (từ 4 đến 20 chữ số), không nhập chữ cái.",
    };
  }
  return { ok: true, playerName, studentId };
}

export function savePlayerInfo(playerName: string, studentId: string): void {
  const payload = JSON.stringify({ playerName, studentId });
  try {
    sessionStorage.setItem(PLAYER_STORAGE_KEY, payload);
  } catch {
    // ignore
  }
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, payload);
  } catch {
    // ignore
  }
}

export function loadPlayerInfo(): { playerName: string; studentId: string } | null {
  for (const store of [
    () => sessionStorage.getItem(PLAYER_STORAGE_KEY),
    () => localStorage.getItem(PLAYER_STORAGE_KEY),
  ]) {
    try {
      const raw = store();
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.playerName === "string" && typeof parsed.studentId === "string") {
        const cleanName = sanitizePlayerNameInput(parsed.playerName).trim();
        const cleanId = sanitizeStudentIdInput(parsed.studentId);
        if (cleanName && cleanId) {
          return { playerName: cleanName, studentId: cleanId };
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export function loadPlayHistory(): PlayHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PlayHistoryItem =>
        Boolean(item) &&
        typeof item.code === "string" &&
        typeof item.playerName === "string"
    );
  } catch {
    return [];
  }
}

export function clearPlayerInfo(): void {
  try {
    sessionStorage.removeItem(PLAYER_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(PLAYER_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function clearPlayHistory(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function savePlayHistoryItem(item: PlayHistoryItem): PlayHistoryItem[] {
  const existing = loadPlayHistory().filter(
    (x) => x.code.toUpperCase() !== item.code.toUpperCase()
  );
  const next = [item, ...existing].slice(0, 100);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
