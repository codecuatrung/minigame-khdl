"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FileJson,
  Gift,
  Home,
  Lock,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Tv,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { difficultyLabel, type Difficulty } from "@database/seeds/quiz";
import { MAJORS } from "@database/seeds/majors";
import { HuphChristmasLogo } from "@frontend/components/HuphChristmasLogo";
import QrCameraScanner from "@frontend/components/QrCameraScanner";
import {
  ChristmasBackgroundScene,
  ChristmasFairyLights,
  FestiveButtonOrnaments,
  FestiveCardTrim,
  PythonSantaMascot,
} from "@frontend/components/ChristmasDecorations";
import {
  ChristmasClickSnowburst,
  ChristmasCursorSparkle,
  ChristmasViewportFrame,
  triggerSnowburstFromEvent,
} from "@frontend/components/ChristmasInteractiveEffects";
import { playBellChime, playClickSparkle } from "@frontend/lib/sound";
import { RewardStickerIcon } from "@frontend/components/RewardIcon";

type AdminTab = "overview" | "booth" | "inventory" | "questions" | "users" | "system";

interface BoothProductRow {
  id: string;
  name: string;
  variant: string;
  category: string;
  price: number;
  stock_total: number;
  stock_remaining: number;
}

interface BoothOrderRow {
  id: number;
  code: string;
  customer_name: string;
  note: string;
  items: Array<{
    productId: string;
    name: string;
    variant: string;
    price: number;
    qty: number;
  }>;
  total_items: number;
  total_price: number;
  status: "pending" | "completed" | "cancelled";
  handled_by: string | null;
  handled_at: string | null;
  created_at: string;
}

interface BoothDashboardPayload {
  summary: {
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    totalItemsSold: number;
  };
  products: BoothProductRow[];
  orders: BoothOrderRow[];
}

interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  role: "admin" | "staff" | "viewer";
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

interface RewardRow {
  id: string;
  tier_name: string;
  min_score: number;
  name: string;
  short_name: string;
  description?: string;
  emoji: string;
  stock_total: number;
  stock_remaining: number;
}

interface SubmissionRow {
  id: number;
  code: string;
  player_name: string;
  student_id: string;
  major_slug: string;
  score: number;
  total_questions: number;
  highest_reward_id: string | null;
  duration_seconds: number;
  redeemed: boolean;
  redeemed_at: string | null;
  redeemed_by: string | null;
  created_at: string;
}

interface AdminStatsPayload {
  summary: {
    totalPlayers: number;
    avgScore: number;
    redeemedCount: number;
    eligibleCount: number;
    perfectCount: number;
  };
  majorCounts: Record<string, number>;
  rewards: RewardRow[];
  submissions: SubmissionRow[];
}

interface QuestionItem {
  difficulty: Difficulty;
  id: string;
  major_slug: string;
  sort_order: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface AuditLogItem {
  id: number;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  detail: Record<string, unknown>;
  ip: string;
  requestId: string;
  createdAt: string;
}

interface HealthReady {
  status: string;
  version: string;
  environment: string;
  database: {
    engine: string;
    schemaVersion: number;
    migrationsApplied: number;
    counts: {
      questions: number;
      rewards: number;
      submissions: number;
      users: number;
    };
  };
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<AdminStatsPayload | null>(null);
  const [loading, setLoading] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [majorFilter, setMajorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "redeemed">("all");

  // Quick QR Redemption + Camera Scanner + Ticket Preview
  const [redeemCode, setRedeemCode] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [previewTicket, setPreviewTicket] = useState<{
    code: string;
    playerName: string;
    studentId: string;
    majorName: string;
    score: number;
    totalQuestions: number;
    rewardText: string;
    redeemed: boolean;
    redeemedAt: string | null;
  } | null>(null);
  const [redeemFeedback, setRedeemFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  // Player Submissions CRUD (Add / Edit / Delete)
  const [playerFormMode, setPlayerFormMode] = useState<null | "create" | "edit">(null);
  const [playerDraft, setPlayerDraft] = useState({
    id: null as number | null,
    playerName: "",
    studentId: "",
    majorSlug: "data-science",
    score: "8",
    durationSeconds: "60",
  });
  const [playerMsg, setPlayerMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingPlayer, setSavingPlayer] = useState(false);

  // Stock editing
  const [stockDrafts, setStockDrafts] = useState<
    Record<string, { total: string; remaining: string }>
  >({});
  const [rewardFormMode, setRewardFormMode] = useState<null | "create" | "edit">(null);
  const [rewardDraft, setRewardDraft] = useState({
    id: "",
    emoji: "🎁",
    tierName: "",
    minScore: "5",
    shortName: "",
    name: "",
    description: "",
    stockTotal: "50",
    stockRemaining: "50",
  });
  const [rewardStatusMsg, setRewardStatusMsg] = useState("");

  // Questions management
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [qMajorFilter, setQMajorFilter] = useState("data-science");
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [qStatusMsg, setQStatusMsg] = useState("");

  // Users management (RBAC)
  const [usersList, setUsersList] = useState<AuthUser[]>([]);
  const [newUser, setNewUser] = useState({
    username: "",
    displayName: "",
    role: "staff" as "admin" | "staff" | "viewer",
    password: "",
  });
  const [userMsg, setUserMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Audit logs & health
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [health, setHealth] = useState<HealthReady | null>(null);

  // Booth bakery orders & stock (Staff + Admin)
  const [boothData, setBoothData] = useState<BoothDashboardPayload | null>(null);
  const [boothOrderFilter, setBoothOrderFilter] = useState<
    "all" | "pending" | "completed" | "cancelled"
  >("all");
  const [boothStockDrafts, setBoothStockDrafts] = useState<
    Record<string, { price: string; total: string; remaining: string }>
  >({});
  const [boothMsg, setBoothMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const can = (perm: string) => permissions.includes(perm);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/auth");
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setPermissions(data.permissions || []);
      } else {
        setUser(null);
        setPermissions([]);
      }
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (majorFilter !== "all") qs.set("major", majorFilter);
      if (statusFilter !== "all") qs.set("status", statusFilter);

      const res = await fetch(`/api/admin/stats?${qs.toString()}`);
      if (res.status === 401) {
        setUser(null);
        return;
      }
      const data: AdminStatsPayload = await res.json();
      setStats(data);
      const drafts: Record<string, { total: string; remaining: string }> = {};
      for (const r of data.rewards || []) {
        drafts[r.id] = {
          total: String(r.stock_total),
          remaining: String(r.stock_remaining),
        };
      }
      setStockDrafts(drafts);
    } finally {
      setLoading(false);
    }
  }, [search, majorFilter, statusFilter]);

  const fetchQuestions = useCallback(async () => {
    const res = await fetch(
      `/api/admin/questions?major=${encodeURIComponent(qMajorFilter)}`
    );
    if (res.ok) {
      const data = await res.json();
      setQuestions(data.questions || []);
    }
  }, [qMajorFilter]);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = await res.json();
      setUsersList(data.users || []);
    }
  }, []);

  const fetchBoothData = useCallback(async () => {
    const res = await fetch(
      `/api/admin/booth?status=${encodeURIComponent(boothOrderFilter)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data: BoothDashboardPayload = await res.json();
      setBoothData(data);
      const drafts: Record<string, { price: string; total: string; remaining: string }> = {};
      for (const p of data.products || []) {
        drafts[p.id] = {
          price: String(p.price),
          total: String(p.stock_total),
          remaining: String(p.stock_remaining),
        };
      }
      setBoothStockDrafts(drafts);
    }
  }, [boothOrderFilter]);

  const fetchSystemData = useCallback(async () => {
    const [logsRes, readyRes] = await Promise.all([
      fetch("/api/admin/audit-logs?limit=100"),
      fetch("/api/health/ready"),
    ]);
    if (logsRes.ok) {
      const d = await logsRes.json();
      setAuditLogs(d.logs || []);
    }
    if (readyRes.ok) {
      const h = await readyRes.json();
      setHealth(h);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user, fetchStats]);

  useEffect(() => {
    if (!user) return;
    if (activeTab === "booth" && can("booth:manage")) fetchBoothData();
    if (activeTab === "questions") fetchQuestions();
    if (activeTab === "users" && can("users:manage")) fetchUsers();
    if (activeTab === "system" && can("audit:read")) fetchSystemData();
  }, [activeTab, user, fetchBoothData, fetchQuestions, fetchUsers, fetchSystemData]);

  useEffect(() => {
    if (user && can("booth:manage")) {
      fetchBoothData();
    }
  }, [user, fetchBoothData]);

  // Tự động cập nhật đơn đặt bánh mới mỗi 15 giây khi Staff/Admin đang mở tab Gian hàng
  useEffect(() => {
    if (!user || activeTab !== "booth" || !can("booth:manage")) return;
    const interval = setInterval(() => {
      fetchBoothData();
    }, 15000);
    return () => clearInterval(interval);
  }, [user, activeTab, fetchBoothData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || data.error || "Đăng nhập thất bại.");
        return;
      }
      setUser(data.user);
      setPermissions(data.permissions || []);
      setPassword("");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setUser(null);
    setPermissions([]);
    setStats(null);
  };

  const handleRedeem = async (codeToRedeem: string) => {
    if (!codeToRedeem.trim()) return;
    setRedeeming(true);
    setRedeemFeedback(null);
    try {
      const res = await fetch("/api/admin/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeToRedeem.trim() }),
      });
      const data = await res.json();
      setRedeemFeedback({
        ok: Boolean(data.ok),
        message: data.message || data.detail || data.error || "Không rõ kết quả.",
      });
      if (data.ok) {
        setRedeemCode("");
        fetchStats();
      }
    } finally {
      setRedeeming(false);
    }
  };

  const openCreatePlayer = () => {
    setPlayerMsg(null);
    setPlayerDraft({
      id: null,
      playerName: "",
      studentId: "",
      majorSlug: "data-science",
      score: "8",
      durationSeconds: "60",
    });
    setPlayerFormMode("create");
  };

  const openEditPlayer = (s: SubmissionRow) => {
    setPlayerMsg(null);
    setPlayerDraft({
      id: s.id,
      playerName: s.player_name,
      studentId: s.student_id,
      majorSlug: s.major_slug,
      score: String(s.score),
      durationSeconds: String(s.duration_seconds),
    });
    setPlayerFormMode("edit");
  };

  const handleSubmitPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlayerMsg(null);
    setSavingPlayer(true);
    try {
      const isCreate = playerFormMode === "create";
      const url = isCreate
        ? "/api/admin/submissions"
        : `/api/admin/submissions/${playerDraft.id}`;
      const res = await fetch(url, {
        method: isCreate ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: playerDraft.playerName,
          studentId: playerDraft.studentId,
          majorSlug: playerDraft.majorSlug,
          score: Number(playerDraft.score),
          durationSeconds: Number(playerDraft.durationSeconds),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPlayerMsg({
          ok: true,
          text: isCreate
            ? `Đã thêm người chơi "${data.submission?.player_name}" (Mã QR: ${data.submission?.code})!`
            : `Đã cập nhật thông tin người chơi "${data.submission?.player_name}" (${data.submission?.code})!`,
        });
        setPlayerFormMode(null);
        fetchStats();
      } else {
        setPlayerMsg({
          ok: false,
          text: data.detail || data.error || "Không thể lưu thông tin người chơi.",
        });
      }
    } finally {
      setSavingPlayer(false);
    }
  };

  const handleDeletePlayer = async (s: SubmissionRow) => {
    const confirmMsg = s.redeemed
      ? `Xóa lượt chơi của "${s.player_name}" (${s.code})?\nLượt này đã đổi quà nên hệ thống sẽ tự động hoàn lại +1 suất tồn kho quà.`
      : `Bạn có chắc muốn xóa lượt chơi của "${s.player_name}" (${s.code})? Sinh viên này sẽ có thể chơi lại bằng MSV ${s.student_id}.`;
    if (!window.confirm(confirmMsg)) return;

    setPlayerMsg(null);
    const res = await fetch(`/api/admin/submissions/${s.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) {
      setPlayerMsg({
        ok: true,
        text: data.stockRestored
          ? `Đã xóa lượt chơi ${s.code} (${s.player_name}) và hoàn lại +1 suất tồn kho quà.`
          : `Đã xóa lượt chơi ${s.code} (${s.player_name}).`,
      });
      if (playerFormMode === "edit" && playerDraft.id === s.id) {
        setPlayerFormMode(null);
      }
      fetchStats();
    } else {
      setPlayerMsg({
        ok: false,
        text: data.detail || data.error || "Không thể xóa lượt chơi.",
      });
    }
  };

  const handleUpdateBoothOrder = async (
    order: BoothOrderRow,
    nextStatus: "completed" | "cancelled"
  ) => {
    if (
      nextStatus === "cancelled" &&
      !window.confirm(
        `Hủy đơn ${order.code} (${order.customer_name}) và hoàn lại tồn kho bánh?`
      )
    ) {
      return;
    }
    setBoothMsg(null);
    const res = await fetch(`/api/admin/booth/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setBoothMsg({
        ok: true,
        text:
          nextStatus === "completed"
            ? `Đã xác nhận giao & thu tiền đơn ${order.code}!`
            : `Đã hủy đơn ${order.code} và tự động hoàn lại tồn kho bánh.`,
      });
      fetchBoothData();
    } else {
      setBoothMsg({
        ok: false,
        text: data.detail || data.error || "Không thể cập nhật trạng thái đơn.",
      });
    }
  };

  const handleDeleteBoothOrder = async (order: BoothOrderRow) => {
    if (
      !window.confirm(
        `Xóa vĩnh viễn đơn ${order.code} (${order.customer_name}) khỏi lịch sử?`
      )
    ) {
      return;
    }
    setBoothMsg(null);
    const res = await fetch(`/api/admin/booth/orders/${order.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) {
      setBoothMsg({
        ok: true,
        text: `Đã xóa đơn ${order.code} khỏi danh sách.`,
      });
      fetchBoothData();
    } else {
      setBoothMsg({
        ok: false,
        text: data.detail || data.error || "Không thể xóa đơn hàng.",
      });
    }
  };

  const handleSaveBoothStock = async (productId: string) => {
    const d = boothStockDrafts[productId];
    if (!d) return;
    setBoothMsg(null);
    const res = await fetch(
      `/api/admin/booth/products/${encodeURIComponent(productId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(can("booth:price") ? { price: Number(d.price) } : {}),
          stockTotal: Number(d.total),
          stockRemaining: Number(d.remaining),
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      setBoothMsg({
        ok: true,
        text: `Đã cập nhật giá & tồn kho cho ${data.product?.name} (${data.product?.variant}).`,
      });
      fetchBoothData();
    } else {
      setBoothMsg({
        ok: false,
        text: data.detail || data.error || "Không thể lưu tồn kho bánh.",
      });
    }
  };

  const handleSaveStock = async (rewardId: string) => {
    const draft = stockDrafts[rewardId];
    if (!draft) return;
    setRewardStatusMsg("");
    const res = await fetch("/api/admin/rewards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: rewardId,
        stockTotal: Number(draft.total),
        stockRemaining: Number(draft.remaining),
      }),
    });
    if (res.ok) {
      setRewardStatusMsg(`Đã lưu tồn kho mốc quà ${rewardId}.`);
      fetchStats();
    }
  };

  const openCreateReward = () => {
    setRewardStatusMsg("");
    setRewardDraft({
      id: "",
      emoji: "🎁",
      tierName: "",
      minScore: "5",
      shortName: "",
      name: "",
      description: "",
      stockTotal: "50",
      stockRemaining: "50",
    });
    setRewardFormMode("create");
  };

  const openEditReward = (r: RewardRow) => {
    setRewardStatusMsg("");
    setRewardDraft({
      id: r.id,
      emoji: r.emoji || "🎁",
      tierName: r.tier_name,
      minScore: String(r.min_score),
      shortName: r.short_name,
      name: r.name,
      description: r.description || r.name,
      stockTotal: String(r.stock_total),
      stockRemaining: String(r.stock_remaining),
    });
    setRewardFormMode("edit");
  };

  const handleSubmitReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setRewardStatusMsg("");
    const isCreate = rewardFormMode === "create";
    const url = isCreate
      ? "/api/admin/rewards"
      : `/api/admin/rewards/${encodeURIComponent(rewardDraft.id)}`;
    const res = await fetch(url, {
      method: isCreate ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: rewardDraft.id || undefined,
        emoji: rewardDraft.emoji,
        tierName: rewardDraft.tierName,
        minScore: Number(rewardDraft.minScore),
        shortName: rewardDraft.shortName,
        name: rewardDraft.name,
        description: rewardDraft.description,
        stockTotal: Number(rewardDraft.stockTotal),
        stockRemaining: Number(rewardDraft.stockRemaining),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRewardStatusMsg(
        isCreate
          ? `Đã thêm phần quà mới (${data.reward?.id}) thành công!`
          : `Đã cập nhật phần quà ${rewardDraft.id} thành công!`
      );
      setRewardFormMode(null);
      fetchStats();
    } else {
      setRewardStatusMsg(data.detail || data.title || "Không thể lưu phần quà.");
    }
  };

  const handleDeleteReward = async (r: RewardRow) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn xoá phần quà "${r.short_name}" (${r.id}) khỏi danh sách hiển thị không?`
      )
    ) {
      return;
    }
    setRewardStatusMsg("");
    const res = await fetch(`/api/admin/rewards/${encodeURIComponent(r.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) {
      setRewardStatusMsg(`Đã xoá phần quà ${r.id} (${r.short_name}).`);
      if (rewardFormMode === "edit" && rewardDraft.id === r.id) {
        setRewardFormMode(null);
      }
      fetchStats();
    } else {
      setRewardStatusMsg(data.detail || "Không thể xoá phần quà.");
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    setQStatusMsg("");
    const res = await fetch(
      `/api/admin/questions/${encodeURIComponent(editingQuestion.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: editingQuestion.question,
          options: editingQuestion.options,
          correctIndex: editingQuestion.correctIndex,
          explanation: editingQuestion.explanation,
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      setQStatusMsg(`Đã lưu thay đổi câu hỏi ${editingQuestion.id}!`);
      setEditingQuestion(null);
      fetchQuestions();
    } else {
      setQStatusMsg(data.detail || data.error || "Lỗi cập nhật câu hỏi.");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const data = await res.json();
    if (res.ok) {
      setUserMsg({
        ok: true,
        text: `Đã tạo tài khoản '${data.user.username}' (${data.user.role}).`,
      });
      setNewUser({ username: "", displayName: "", role: "staff", password: "" });
      fetchUsers();
    } else {
      setUserMsg({
        ok: false,
        text: data.detail || data.error || "Không thể tạo tài khoản.",
      });
    }
  };

  const handleToggleUserActive = async (target: AuthUser) => {
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !target.isActive }),
    });
    if (res.ok) fetchUsers();
  };

  const handleLookupTicket = async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) return;
    setRedeemCode(clean);
    setRedeemFeedback(null);
    setPreviewTicket(null);
    try {
      const res = await fetch(`/api/results/${encodeURIComponent(clean)}`);
      if (!res.ok) {
        const localMatch = stats?.submissions.find(
          (s) =>
            s.code.toUpperCase() === clean.toUpperCase() ||
            s.student_id.toUpperCase() === clean.toUpperCase()
        );
        if (localMatch) {
          const mj = MAJORS.find((m) => m.slug === localMatch.major_slug);
          const rw = stats?.rewards.find((r) => r.id === localMatch.highest_reward_id);
          setPreviewTicket({
            code: localMatch.code,
            playerName: localMatch.player_name,
            studentId: localMatch.student_id,
            majorName: mj?.name || localMatch.major_slug,
            score: localMatch.score,
            totalQuestions: localMatch.total_questions,
            rewardText: rw ? `${rw.emoji} ${rw.name}` : "Chưa đạt mốc quà",
            redeemed: localMatch.redeemed,
            redeemedAt: localMatch.redeemed_at,
          });
          return;
        }
        setRedeemFeedback({ ok: false, message: `Không tìm thấy mã '${clean}'.` });
        return;
      }
      const data = await res.json();
      setPreviewTicket({
        code: data.submission.code,
        playerName: data.submission.player_name,
        studentId: data.submission.student_id,
        majorName: data.major?.name || data.submission.major_slug,
        score: data.submission.score,
        totalQuestions: data.submission.total_questions,
        rewardText: data.effectiveGift
          ? `${data.effectiveGift.emoji} ${data.effectiveGift.label}${
              data.effectiveGift.kind !== "exact" && !data.submission.redeemed
                ? " (tự động quy đổi)"
                : ""
            }`
          : data.highestReward
          ? `${data.highestReward.emoji} ${data.highestReward.name}`
          : "Chưa đạt mốc quà",
        redeemed: Boolean(data.submission.redeemed),
        redeemedAt: data.submission.redeemed_at || null,
      });
    } catch {
      setRedeemFeedback({ ok: false, message: "Lỗi tra cứu thông tin mã QR." });
    }
  };

  const handleExportCsv = () => {
    if (!stats) return;
    const csvSafe = (raw: string | number | null | undefined) => {
      const str = String(raw ?? "");
      const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };
    const majorNameMap = new Map(MAJORS.map((m) => [m.slug, m.name]));
    const rewardNameMap = new Map(
      stats.rewards.map((r) => [r.id, `${r.short_name} (${r.name})`])
    );

    const headers = [
      "STT",
      "Mã QR",
      "Họ và tên",
      "Mã sinh viên",
      "Ngành học",
      "Điểm",
      "Tổng câu",
      "Thời gian (giây)",
      "Mốc quà cao nhất",
      "Trạng thái đổi quà",
      "Thời điểm trao quà",
      "Người trao quà",
      "Thời điểm chơi",
    ];
    const rows = stats.submissions.map((s, idx) => [
      csvSafe(idx + 1),
      csvSafe(s.code),
      csvSafe(s.player_name),
      csvSafe(s.student_id),
      csvSafe(majorNameMap.get(s.major_slug) || s.major_slug),
      csvSafe(s.score),
      csvSafe(s.total_questions),
      csvSafe(s.duration_seconds),
      csvSafe(
        s.highest_reward_id
          ? rewardNameMap.get(s.highest_reward_id) || s.highest_reward_id
          : "Chưa đạt mốc quà"
      ),
      csvSafe(s.redeemed ? "Đã nhận quà" : "Chưa nhận"),
      csvSafe(s.redeemed_at || ""),
      csvSafe(s.redeemed_by || ""),
      csvSafe(s.created_at),
    ]);
    const csv =
      "\uFEFF" +
      [headers.map(csvSafe).join(","), ...rows.map((r) => r.join(","))].join(
        "\r\n"
      );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `HUPH-Winter-Quest-BaoCao-${stamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A]">
        <Sparkles className="h-8 w-8 animate-spin text-sky-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#060D1C] p-4">
        <ChristmasViewportFrame />
        <ChristmasCursorSparkle />
        <ChristmasClickSnowburst />
        <ChristmasBackgroundScene subtle />
        <form
          onSubmit={handleLogin}
          className="glass-card cyber-glow relative z-10 w-full max-w-md rounded-3xl p-7"
        >
          <FestiveCardTrim variant="panel" accentColor="#38BDF8" />
          <div className="relative z-10 text-center">
            <HuphChristmasLogo className="mx-auto mb-3 h-16 w-16" />
            <h1 className="font-serif text-xl font-black text-white">
              HUPH Winter Quest • Quản Trị BTC
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Bảo mật PBKDF2-SHA256 + JWT HS256 + Phân quyền RBAC 3 vai trò
            </p>
          </div>

          <div className="relative z-10 mt-5 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Tên đăng nhập
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full rounded-xl border border-slate-600 bg-slate-900/90 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Mật khẩu
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu BTC..."
                className="w-full rounded-xl border border-slate-600 bg-slate-900/90 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                required
              />
            </div>
          </div>

          {authError && (
            <div className="relative z-10 mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-200">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            onClick={(e) => {
              triggerSnowburstFromEvent(e);
              playBellChime(true);
            }}
            className="cta-shimmer festive-cta relative z-10 mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            <FestiveButtonOrnaments />
            <Lock className="relative z-10 h-4 w-4 text-amber-200" />
            <span className="relative z-10">
              {loggingIn ? "Đang xác thực..." : "Đăng nhập Hệ Thống BTC"}
            </span>
          </button>

          <div className="relative z-10 mt-4 text-center">
            <Link
              href="/"
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <Home className="h-3.5 w-3.5 text-sky-400" /> Quay lại trang minigame
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const maxMajorCount = Math.max(
    1,
    ...Object.values(stats?.majorCounts || { a: 1 })
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060D1C] pb-16">
      <ChristmasViewportFrame />
      <ChristmasCursorSparkle />
      <ChristmasClickSnowburst />
      <ChristmasBackgroundScene subtle />

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="festive-nav-btn rounded-xl p-2 text-slate-200 hover:text-white"
              title="Trang chủ"
            >
              <Home className="h-4 w-4 text-sky-400" />
            </Link>
            <HuphChristmasLogo className="h-9 w-9 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-base font-black text-white">
                  BTC Control Center • HUPH Winter Quest
                </h1>
                <PythonSantaMascot className="h-5 w-5 shrink-0" />
                <span className="rounded-full bg-amber-500/20 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Xin chào <strong className="text-slate-200">{user.displayName}</strong> ({user.username})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/tv"
              target="_blank"
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl border-amber-400/45 px-3 py-1.5 text-xs font-bold text-amber-300 hover:text-amber-100"
              title="Mở màn hình chiếu LED / TV gian hàng"
            >
              <Tv className="h-3.5 w-3.5" />
              Màn hình TV
            </Link>
            <button
              type="button"
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                fetchStats();
              }}
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-sky-400 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
            <button
              type="button"
              onClick={(e) => {
                triggerSnowburstFromEvent(e);
                playClickSparkle(true);
                handleExportCsv();
              }}
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl border-emerald-400/45 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-100 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất Excel (.csv)
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl border-red-400/45 px-3 py-1.5 text-xs font-bold text-red-300 hover:text-red-100 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 pb-2.5">
          {[
            { id: "overview" as const, label: "Phát quà QR & Thống kê", icon: QrCode, show: true, badge: 0 },
            {
              id: "booth" as const,
              label: "Đơn Bánh & Kho Gian Hàng",
              icon: Store,
              show: can("booth:manage"),
              badge: boothData?.summary.pendingOrders || 0,
            },
            { id: "inventory" as const, label: "Tồn kho Quà", icon: Gift, show: true, badge: 0 },
            { id: "questions" as const, label: "Ngân hàng câu hỏi", icon: BookOpen, show: true, badge: 0 },
            { id: "users" as const, label: "Phân quyền RBAC", icon: Shield, show: can("users:manage"), badge: 0 },
            { id: "system" as const, label: "Audit Logs & Hệ thống", icon: Activity, show: can("audit:read"), badge: 0 },
          ]
            .filter((t) => t.show)
            .map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    triggerSnowburstFromEvent(e);
                    playClickSparkle(true);
                    setActiveTab(tab.id);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? "border border-amber-300/75 bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.42)]"
                      : "festive-nav-btn text-slate-300 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                  {tab.badge > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </header>

      <ChristmasFairyLights />

      <main className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 pt-6">
        {/* TAB 1: OVERVIEW & QR REDEMPTION */}
        {activeTab === "overview" && (
          <>
            {can("redeem:execute") && (
              <section className="glass-card cyber-glow relative rounded-3xl p-5 sm:p-6">
                <FestiveCardTrim variant="panel" accentColor="#38BDF8" />
                <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-sky-400" />
                    <h2 className="font-serif text-base font-extrabold text-white">
                      Quét Camera QR / Nhập Mã hoặc MSV để Xác Nhận Phát Quà
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerSnowburstFromEvent(e);
                      setScannerOpen((v) => !v);
                    }}
                    className={`festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                      scannerOpen
                        ? "border-red-400/60 text-red-200"
                        : "border-sky-400/55 text-sky-200 hover:text-white"
                    }`}
                  >
                    <Camera className="h-4 w-4 text-amber-300" />
                    {scannerOpen ? "Đóng Camera Quét QR" : "Quét QR bằng Camera"}
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRedeem(redeemCode);
                    setPreviewTicket(null);
                  }}
                  className="relative z-10 flex flex-col gap-3 sm:flex-row"
                >
                  <input
                    type="text"
                    value={redeemCode}
                    onChange={(e) => setRedeemCode(e.target.value)}
                    placeholder="Nhập hoặc quét mã QR (VD: HUPH-ABC-123) hoặc Mã sinh viên..."
                    className="flex-1 rounded-xl border border-slate-600 bg-slate-900/90 px-4 py-3 font-mono text-sm text-white outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerSnowburstFromEvent(e);
                      handleLookupTicket(redeemCode);
                    }}
                    disabled={!redeemCode.trim()}
                    className="festive-nav-btn rounded-xl border-sky-400/45 px-4 py-3 text-sm font-bold text-sky-200 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    Tra cứu
                  </button>
                  <button
                    type="submit"
                    disabled={redeeming}
                    onClick={(e) => {
                      triggerSnowburstFromEvent(e);
                      playBellChime(true);
                    }}
                    className="cta-shimmer festive-cta relative inline-flex items-center justify-center gap-2 rounded-2xl px-9 py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    <FestiveButtonOrnaments />
                    <Gift className="relative z-10 h-4 w-4 text-amber-200" />
                    <span className="relative z-10">
                      {redeeming ? "Đang xử lý..." : "Xác Nhận Đã Trao Quà"}
                    </span>
                  </button>
                </form>

                {scannerOpen && (
                  <QrCameraScanner
                    onScan={(code) => {
                      setScannerOpen(false);
                      handleLookupTicket(code);
                    }}
                    onClose={() => setScannerOpen(false)}
                  />
                )}

                {previewTicket && (
                  <div className="mt-4 rounded-2xl border border-amber-400/50 bg-slate-900/90 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-sky-500/20 px-2 py-0.5 font-mono font-bold text-sky-300">
                            {previewTicket.code}
                          </span>
                          <span className="text-sm font-extrabold text-white">
                            {previewTicket.playerName}
                          </span>
                          <span className="font-mono text-slate-400">
                            ({previewTicket.studentId})
                          </span>
                        </div>
                        <p className="text-slate-300">
                          Ngành: <strong>{previewTicket.majorName}</strong> • Điểm:{" "}
                          <strong className="text-amber-300">
                            {previewTicket.score}/{previewTicket.totalQuestions}
                          </strong>
                        </p>
                        <p className="text-emerald-300 font-bold">
                          Quà cần trao: {previewTicket.rewardText}
                        </p>
                      </div>

                      {previewTicket.redeemed ? (
                        <span className="rounded-xl border border-red-400/50 bg-red-500/20 px-4 py-2 text-xs font-extrabold text-red-200">
                          ⚠️ Đã đổi quà lúc {previewTicket.redeemedAt}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={redeeming}
                          onClick={async () => {
                            await handleRedeem(previewTicket.code);
                            setPreviewTicket(null);
                          }}
                          className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
                        >
                          ✅ Xác nhận trao quà ngay
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {redeemFeedback && (
                  <div
                    className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
                      redeemFeedback.ok
                        ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                        : "border-red-400/50 bg-red-500/15 text-red-200"
                    }`}
                  >
                    {redeemFeedback.ok ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-red-400" />
                    )}
                    <span>{redeemFeedback.message}</span>
                  </div>
                )}
              </section>
            )}

            {stats && (
              <>
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="glass-card rounded-2xl p-4">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-sky-400" /> Tổng lượt chơi
                    </p>
                    <p className="mt-1 text-2xl font-black text-white">
                      {stats.summary.totalPlayers}
                    </p>
                  </div>
                  <div className="glass-card rounded-2xl p-4">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <BarChart3 className="h-3.5 w-3.5 text-amber-400" /> Điểm trung bình
                    </p>
                    <p className="mt-1 text-2xl font-black text-amber-300">
                      {stats.summary.avgScore} / 10
                    </p>
                  </div>
                  <div className="glass-card rounded-2xl p-4">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Gift className="h-3.5 w-3.5 text-emerald-400" /> Đã trao quà
                    </p>
                    <p className="mt-1 text-2xl font-black text-emerald-400">
                      {stats.summary.redeemedCount}
                      <span className="text-xs font-normal text-slate-400">
                        {" "}
                        / {stats.summary.eligibleCount} đủ mốc
                      </span>
                    </p>
                  </div>
                  <div className="glass-card rounded-2xl p-4">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-pink-400" /> Đạt 10/10
                    </p>
                    <p className="mt-1 text-2xl font-black text-pink-300">
                      {stats.summary.perfectCount}
                    </p>
                  </div>
                </section>

                {/* Major Chart */}
                <section className="glass-card rounded-3xl p-5">
                  <h3 className="mb-4 text-sm font-extrabold text-white">
                    Phân bổ người chơi theo 6 Ngành HUPH
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {MAJORS.map((m) => {
                      const count = stats.majorCounts[m.slug] || 0;
                      const widthPct = Math.round((count / maxMajorCount) * 100);
                      return (
                        <div key={m.slug}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="font-semibold text-slate-200">
                              {m.name}
                            </span>
                            <span className="font-mono font-bold text-slate-300">
                              {count} lượt
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.max(count > 0 ? 6 : 0, widthPct)}%`,
                                backgroundColor: m.theme.primary,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Submissions Table */}
                <section className="glass-card relative rounded-3xl p-5">
                  <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
                  <div className="relative z-10 mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-serif text-base font-extrabold text-white">
                        Danh sách người chơi ({stats.submissions.length})
                      </h3>
                      {can("submissions:write") && (
                        <button
                          type="button"
                          onClick={(e) => {
                            triggerSnowburstFromEvent(e);
                            openCreatePlayer();
                          }}
                          className="cta-shimmer festive-cta relative inline-flex items-center gap-1.5 rounded-xl px-6 py-1.5 text-xs font-extrabold text-white transition hover:brightness-110 cursor-pointer"
                        >
                          <FestiveButtonOrnaments />
                          <UserPlus className="relative z-10 h-3.5 w-3.5 text-amber-200" />
                          <span className="relative z-10">Thêm người chơi</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Tìm tên, MSV, mã QR..."
                          className="rounded-xl border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>

                      <select
                        value={majorFilter}
                        onChange={(e) => setMajorFilter(e.target.value)}
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
                      >
                        <option value="all">Tất cả 6 ngành</option>
                        {MAJORS.map((m) => (
                          <option key={m.slug} value={m.slug}>
                            {m.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(
                            e.target.value as "all" | "pending" | "redeemed"
                          )
                        }
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
                      >
                        <option value="all">Mọi trạng thái</option>
                        <option value="pending">Chưa nhận quà</option>
                        <option value="redeemed">Đã nhận quà</option>
                      </select>
                    </div>
                  </div>

                  {playerMsg && (
                    <div
                      className={`relative z-10 mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                        playerMsg.ok
                          ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                          : "border-red-400/45 bg-red-500/15 text-red-200"
                      }`}
                    >
                      {playerMsg.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-red-400" />
                      )}
                      <span>{playerMsg.text}</span>
                    </div>
                  )}

                  {playerFormMode && can("submissions:write") && (
                    <form
                      onSubmit={handleSubmitPlayer}
                      className="relative z-10 mb-4 space-y-3 rounded-2xl border border-amber-400/50 bg-slate-900/90 p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-serif text-sm font-extrabold text-amber-300">
                          {playerFormMode === "create"
                            ? "➕ Thêm người chơi mới (Tự sinh Mã QR & Mốc quà)"
                            : `✏️ Chỉnh sửa thông tin người chơi #${playerDraft.id}`}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setPlayerFormMode(null)}
                          className="text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
                        >
                          Đóng
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                            Họ và tên *
                          </label>
                          <input
                            type="text"
                            value={playerDraft.playerName}
                            onChange={(e) =>
                              setPlayerDraft((p) => ({
                                ...p,
                                playerName: e.target.value,
                              }))
                            }
                            placeholder="VD: Nguyễn Minh Anh"
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                            required
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                            Mã sinh viên *
                          </label>
                          <input
                            type="text"
                            value={playerDraft.studentId}
                            onChange={(e) =>
                              setPlayerDraft((p) => ({
                                ...p,
                                studentId: e.target.value,
                              }))
                            }
                            placeholder="VD: 23010123"
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-400"
                            required
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                            Ngành học
                          </label>
                          <select
                            value={playerDraft.majorSlug}
                            onChange={(e) =>
                              setPlayerDraft((p) => ({
                                ...p,
                                majorSlug: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                          >
                            {MAJORS.map((m) => (
                              <option key={m.slug} value={m.slug}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                            Điểm (0 – 10)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={playerDraft.score}
                            onChange={(e) =>
                              setPlayerDraft((p) => ({ ...p, score: e.target.value }))
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-400"
                            required
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                            Thời gian (giây)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={3600}
                            value={playerDraft.durationSeconds}
                            onChange={(e) =>
                              setPlayerDraft((p) => ({
                                ...p,
                                durationSeconds: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-400"
                            required
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setPlayerFormMode(null)}
                          className="festive-nav-btn rounded-xl px-4 py-2 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={savingPlayer}
                          className="cta-shimmer festive-cta relative inline-flex items-center gap-1.5 rounded-xl px-7 py-2 text-xs font-extrabold text-white disabled:opacity-60 cursor-pointer"
                        >
                          <FestiveButtonOrnaments />
                          <span className="relative z-10">
                            {savingPlayer
                              ? "Đang lưu..."
                              : playerFormMode === "create"
                              ? "Lưu & Tạo Mã QR"
                              : "Lưu thay đổi"}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="relative z-10 overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-700 text-slate-400">
                          <th className="py-2.5 pr-3">Mã QR</th>
                          <th className="py-2.5 pr-3">Người chơi</th>
                          <th className="py-2.5 pr-3">Mã sinh viên</th>
                          <th className="py-2.5 pr-3">Ngành</th>
                          <th className="py-2.5 pr-3">Điểm</th>
                          <th className="py-2.5 pr-3">Mốc Quà</th>
                          <th className="py-2.5 pr-3">Trạng thái</th>
                          <th className="py-2.5 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {stats.submissions.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              Chưa có dữ liệu người chơi nào phù hợp.
                            </td>
                          </tr>
                        ) : (
                          stats.submissions.map((s) => {
                            const major = MAJORS.find((m) => m.slug === s.major_slug);
                            return (
                              <tr key={s.id} className="hover:bg-slate-800/40">
                                <td className="py-3 pr-3 font-mono font-bold text-amber-300">
                                  <Link href={`/result/${s.code}`} className="hover:underline">
                                    {s.code}
                                  </Link>
                                </td>
                                <td className="py-3 pr-3 font-semibold text-white">
                                  {s.player_name}
                                </td>
                                <td className="py-3 pr-3 font-mono text-slate-300">
                                  {s.student_id}
                                </td>
                                <td className="py-3 pr-3 text-slate-300">
                                  {major?.shortName || s.major_slug}
                                </td>
                                <td className="py-3 pr-3 font-mono font-bold text-emerald-400">
                                  {s.score}/{s.total_questions}
                                </td>
                                <td className="py-3 pr-3">
                                  {s.highest_reward_id ? (
                                    <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono font-bold text-sky-300">
                                      {stats.rewards.find((r) => r.id === s.highest_reward_id)?.short_name ?? s.highest_reward_id}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">—</span>
                                  )}
                                </td>
                                <td className="py-3 pr-3">
                                  {s.redeemed ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-300">
                                      ✓ Đã trao ({s.redeemed_by || "BTC"})
                                    </span>
                                  ) : s.highest_reward_id ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-300">
                                      Chờ trao
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">Không đạt mốc</span>
                                  )}
                                </td>
                                <td className="py-3 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {!s.redeemed && s.highest_reward_id && can("redeem:execute") && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          triggerSnowburstFromEvent(e);
                                          playBellChime(true);
                                          handleRedeem(s.code);
                                        }}
                                        className="rounded-lg bg-emerald-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                                      >
                                        Trao quà
                                      </button>
                                    )}
                                    {can("submissions:write") && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => openEditPlayer(s)}
                                          title="Sửa thông tin người chơi"
                                          className="festive-nav-btn inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-sky-300 hover:text-white cursor-pointer"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                          Sửa
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeletePlayer(s)}
                                          title="Xóa lượt chơi này"
                                          className="festive-nav-btn inline-flex items-center gap-1 rounded-lg border-red-400/40 px-2 py-1 text-[11px] font-bold text-red-300 hover:text-red-100 cursor-pointer"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                          Xóa
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {/* TAB BOOTH: BAKERY ORDERS & STOCK TRACKING (ADMIN + STAFF) */}
        {activeTab === "booth" && can("booth:manage") && (
          <div className="space-y-6">
            {/* Summary KPIs */}
            {boothData && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="glass-card rounded-2xl p-4">
                  <p className="text-[11px] font-semibold text-slate-400">Tổng đơn đặt bánh</p>
                  <p className="mt-1 font-mono text-2xl font-black text-white">
                    {boothData.summary.totalOrders}
                  </p>
                </div>
                <div className="glass-card rounded-2xl border-amber-400/40 p-4">
                  <p className="text-[11px] font-semibold text-amber-300">Đang chờ lấy tại quầy</p>
                  <p className="mt-1 font-mono text-2xl font-black text-amber-300">
                    {boothData.summary.pendingOrders}
                  </p>
                </div>
                <div className="glass-card rounded-2xl border-emerald-400/40 p-4">
                  <p className="text-[11px] font-semibold text-emerald-300">Đã giao &amp; thu tiền</p>
                  <p className="mt-1 font-mono text-2xl font-black text-emerald-300">
                    {boothData.summary.completedOrders}
                  </p>
                </div>
                <div className="glass-card rounded-2xl border-sky-400/40 p-4">
                  <p className="text-[11px] font-semibold text-sky-300">
                    Doanh thu ({boothData.summary.totalItemsSold} phần)
                  </p>
                  <p className="mt-1 font-mono text-xl font-black text-sky-200">
                    {boothData.summary.totalRevenue.toLocaleString("vi-VN")}đ
                  </p>
                </div>
              </div>
            )}

            {boothMsg && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                  boothMsg.ok
                    ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                    : "border-red-400/45 bg-red-500/15 text-red-200"
                }`}
              >
                {boothMsg.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-red-400" />
                )}
                <span>{boothMsg.text}</span>
              </div>
            )}

            {/* Incoming Customer Orders */}
            <section className="glass-card relative rounded-3xl p-5 sm:p-6">
              <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
              <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-amber-300" />
                  <h2 className="font-serif text-base font-extrabold text-white">
                    Đơn Đặt Bánh Từ Trang Gian Hàng ({boothData?.orders.length ?? 0})
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={boothOrderFilter}
                    onChange={(e) =>
                      setBoothOrderFilter(
                        e.target.value as "all" | "pending" | "completed" | "cancelled"
                      )
                    }
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
                  >
                    <option value="all">Tất cả đơn</option>
                    <option value="pending">Chờ lấy</option>
                    <option value="completed">Đã giao</option>
                    <option value="cancelled">Đã hủy</option>
                  </select>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerSnowburstFromEvent(e);
                      fetchBoothData();
                    }}
                    className="festive-nav-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-sky-200 hover:text-white cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Tải lại đơn
                  </button>
                </div>
              </div>

              <div className="relative z-10 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400">
                      <th className="py-2.5 pr-3">Mã đơn</th>
                      <th className="py-2.5 pr-3">Khách hàng</th>
                      <th className="py-2.5 pr-3">Chi tiết bánh đặt</th>
                      <th className="py-2.5 pr-3">Tổng tiền</th>
                      <th className="py-2.5 pr-3">Trạng thái</th>
                      <th className="py-2.5 text-right">Xử lý tại quầy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {!boothData || boothData.orders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Chưa có đơn đặt bánh nào từ khách hàng.
                        </td>
                      </tr>
                    ) : (
                      boothData.orders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-slate-800/40">
                          <td className="py-3 pr-3 font-mono font-bold text-amber-300">
                            <div>{ord.code}</div>
                            <div className="text-[10px] font-normal text-slate-500">
                              {ord.created_at}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-bold text-white">{ord.customer_name}</p>
                            {ord.note && (
                              <p className="mt-0.5 text-[11px] text-sky-300">
                                📝 {ord.note}
                              </p>
                            )}
                          </td>
                          <td className="py-3 pr-3">
                            <ul className="space-y-0.5">
                              {ord.items.map((it, idx) => (
                                <li key={idx} className="text-slate-200">
                                  <strong className="text-amber-200">{it.qty}×</strong>{" "}
                                  {it.name}{" "}
                                  <span className="text-slate-400">({it.variant})</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="py-3 pr-3 font-mono font-extrabold text-emerald-300">
                            {ord.total_price.toLocaleString("vi-VN")}đ
                          </td>
                          <td className="py-3 pr-3">
                            {ord.status === "completed" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-300">
                                ✓ Đã giao ({ord.handled_by || "BTC"})
                              </span>
                            ) : ord.status === "cancelled" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 font-bold text-red-300">
                                ✕ Đã hủy
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-300">
                                ⏳ Chờ lấy
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            {ord.status === "pending" && (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    triggerSnowburstFromEvent(e);
                                    playBellChime(true);
                                    handleUpdateBoothOrder(ord, "completed");
                                  }}
                                  className="rounded-lg bg-emerald-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                                >
                                  ✓ Đã giao
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBoothOrder(ord, "cancelled")}
                                  className="festive-nav-btn rounded-lg border-red-400/45 px-2.5 py-1 font-bold text-red-300 hover:text-red-100 cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            )}
                            {ord.status === "cancelled" && (
                              <button
                                type="button"
                                onClick={() => handleDeleteBoothOrder(ord)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/10 px-2.5 py-1 font-bold text-red-300 hover:bg-red-500/20 hover:text-red-100 cursor-pointer"
                                title="Xóa vĩnh viễn đơn đã hủy khỏi lịch sử"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Xóa
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Live Bakery Stock Management */}
            <section className="glass-card relative rounded-3xl p-5 sm:p-6">
              <FestiveCardTrim variant="panel" accentColor="#38BDF8" />
              <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-base font-extrabold text-white">
                    Tồn Kho Bánh &amp; Combo Gian Hàng (Đồng bộ trực tiếp lên /gian-hang)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Cập nhật số lượng bánh thực tế mang ra trại — tự động trừ khi khách đặt và hoàn lại khi hủy đơn
                  </p>
                </div>
              </div>

              <div className="relative z-10 grid gap-3 sm:grid-cols-2">
                {(boothData?.products || []).map((prod) => {
                  const draft = boothStockDrafts[prod.id] || {
                    price: String(prod.price),
                    total: String(prod.stock_total),
                    remaining: String(prod.stock_remaining),
                  };
                  const sold = Math.max(0, prod.stock_total - prod.stock_remaining);
                  return (
                    <div
                      key={prod.id}
                      className="rounded-2xl border border-slate-700/80 bg-slate-900/75 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white">{prod.name}</p>
                          <p className="text-xs font-semibold text-amber-300">
                            {prod.variant}
                          </p>
                        </div>
                        <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200">
                          Đã đặt: {sold} · Còn: {prod.stock_remaining}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <label className="mb-1 block text-[10px] text-slate-400">
                            Giá bán (đ) {!can("booth:price") && <span title="Chỉ Admin mới được đổi giá">🔒</span>}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            disabled={!can("booth:price")}
                            title={!can("booth:price") ? "Chỉ tài khoản Admin mới được phép đổi giá bán" : undefined}
                            value={draft.price}
                            onChange={(e) =>
                              setBoothStockDrafts((prev) => ({
                                ...prev,
                                [prod.id]: { ...draft, price: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-white outline-none focus:border-sky-400 disabled:opacity-55 disabled:cursor-not-allowed"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] text-slate-400">
                            Tổng kho
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.total}
                            onChange={(e) =>
                              setBoothStockDrafts((prev) => ({
                                ...prev,
                                [prod.id]: { ...draft, total: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-white outline-none focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] text-slate-400">
                            Còn lại
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.remaining}
                            onChange={(e) =>
                              setBoothStockDrafts((prev) => ({
                                ...prev,
                                [prod.id]: { ...draft, remaining: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-white outline-none focus:border-sky-400"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            triggerSnowburstFromEvent(e);
                            handleSaveBoothStock(prod.id);
                          }}
                          className="festive-nav-btn rounded-lg border-amber-400/50 px-3.5 py-1.5 text-xs font-extrabold text-amber-200 hover:text-white cursor-pointer"
                        >
                          Lưu tồn kho
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: REWARDS & INVENTORY CRUD */}
        {activeTab === "inventory" && stats && (
          <section className="glass-card relative rounded-3xl p-6 space-y-4">
            <FestiveCardTrim variant="panel" accentColor="#FBBF24" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-base font-extrabold text-white">
                  Quản lý Phần Quà &amp; Tồn Kho ({stats.rewards.length} mốc quà)
                </h2>
                <p className="text-xs text-slate-400">
                  Thêm, sửa hoặc xoá phần quà — tự động đồng bộ ngay lên Trang chủ, màn hình chơi, TV và Trợ lý AI
                </p>
              </div>
              {can("rewards:write") && (
                <button
                  type="button"
                  onClick={(e) => {
                    triggerSnowburstFromEvent(e);
                    openCreateReward();
                  }}
                  className="cta-shimmer festive-cta relative inline-flex items-center gap-1.5 rounded-2xl px-8 py-2.5 text-xs font-extrabold text-white transition hover:brightness-110 cursor-pointer"
                >
                  <FestiveButtonOrnaments />
                  <Plus className="relative z-10 h-4 w-4 text-amber-200" />
                  <span className="relative z-10">Thêm phần quà mới</span>
                </button>
              )}
            </div>

            {rewardStatusMsg && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200">
                {rewardStatusMsg}
              </div>
            )}

            {rewardFormMode && can("rewards:write") && (
              <form
                onSubmit={handleSubmitReward}
                className="rounded-2xl border border-amber-400/50 bg-slate-900/90 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-amber-300">
                    {rewardFormMode === "create"
                      ? "✨ Thêm mốc phần quà mới"
                      : `✏️ Chỉnh sửa phần quà (${rewardDraft.id})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setRewardFormMode(null)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                      Biểu tượng (Emoji)
                    </label>
                    <input
                      type="text"
                      value={rewardDraft.emoji}
                      onChange={(e) =>
                        setRewardDraft({ ...rewardDraft, emoji: e.target.value })
                      }
                      placeholder="🎁"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-center text-base text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                      Điểm tối thiểu (1–10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={rewardDraft.minScore}
                      onChange={(e) =>
                        setRewardDraft({ ...rewardDraft, minScore: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-amber-300"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                      Tổng suất quà
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rewardDraft.stockTotal}
                      onChange={(e) =>
                        setRewardDraft({ ...rewardDraft, stockTotal: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                      Còn lại
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rewardDraft.stockRemaining}
                      onChange={(e) =>
                        setRewardDraft({
                          ...rewardDraft,
                          stockRemaining: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-emerald-300"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                      Tên mốc quà (VD: Mốc Quà Đột Phá)
                    </label>
                    <input
                      type="text"
                      value={rewardDraft.tierName}
                      onChange={(e) =>
                        setRewardDraft({ ...rewardDraft, tierName: e.target.value })
                      }
                      placeholder="Mốc Quà Khởi Động / Quà Đặc Biệt..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                      Tên ngắn hiển thị trên thẻ (VD: Kẹo gậy Noel)
                    </label>
                    <input
                      type="text"
                      value={rewardDraft.shortName}
                      onChange={(e) =>
                        setRewardDraft({ ...rewardDraft, shortName: e.target.value })
                      }
                      placeholder="Bình giữ nhiệt HUPH..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                    Tên đầy đủ phần quà
                  </label>
                  <input
                    type="text"
                    value={rewardDraft.name}
                    onChange={(e) =>
                      setRewardDraft({ ...rewardDraft, name: e.target.value })
                    }
                    placeholder="Bình giữ nhiệt inox khắc logo Trường ĐH Y tế Công cộng"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                    Mô tả ngắn (hiển thị trong popup chúc mừng)
                  </label>
                  <textarea
                    rows={2}
                    value={rewardDraft.description}
                    onChange={(e) =>
                      setRewardDraft({ ...rewardDraft, description: e.target.value })
                    }
                    placeholder="Lời chúc mừng / mô tả quà tặng..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
                  />
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  {rewardFormMode === "create"
                    ? "Thêm phần quà vào hệ thống"
                    : "Lưu thay đổi phần quà"}
                </button>
              </form>
            )}

            <div className="space-y-3">
              {stats.rewards.length === 0 ? (
                <p className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-xs text-slate-400">
                  Chưa có mốc quà nào. Hãy bấm &ldquo;Thêm phần quà mới&rdquo; ở góc trên!
                </p>
              ) : (
                stats.rewards.map((r) => {
                  const draft = stockDrafts[r.id] || {
                    total: String(r.stock_total),
                    remaining: String(r.stock_remaining),
                  };
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-4"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <RewardStickerIcon rewardId={r.id} emoji={r.emoji} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                              {r.id}
                            </span>
                            <p className="text-sm font-bold text-white">
                              {r.tier_name}{" "}
                              <span className="text-amber-300">(≥{r.min_score}/10)</span>
                            </p>
                          </div>
                          <p className="text-xs font-semibold text-emerald-300 mt-0.5">
                            {r.short_name} — <span className="font-normal text-slate-300">{r.name}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <label className="text-slate-400">Còn lại:</label>
                        <input
                          type="number"
                          min={0}
                          disabled={!can("rewards:write")}
                          value={draft.remaining}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [r.id]: { ...draft, remaining: e.target.value },
                            }))
                          }
                          className="w-16 rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-center font-mono text-emerald-300"
                        />
                        <span className="text-slate-500">/</span>
                        <input
                          type="number"
                          min={0}
                          disabled={!can("rewards:write")}
                          value={draft.total}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [r.id]: { ...draft, total: e.target.value },
                            }))
                          }
                          className="w-16 rounded-lg border border-slate-600 bg-slate-950 px-2 py-1.5 text-center font-mono text-slate-200"
                        />
                        {can("rewards:write") && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveStock(r.id)}
                              className="rounded-lg bg-sky-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                            >
                              Lưu kho
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditReward(r)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                              title="Sửa thông tin phần quà"
                            >
                              <Edit3 className="h-3.5 w-3.5" /> Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReward(r)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/15 px-2.5 py-1.5 font-bold text-red-200 hover:bg-red-500/25 cursor-pointer"
                              title="Xoá phần quà"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Xoá
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-500/5 p-4">
              <p className="mb-3 text-xs font-bold text-amber-200">
                Quy đổi tự động khi hết kho mốc trên:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-900/70 p-3">
                  <RewardStickerIcon kind="combo" emoji="🎁" size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Combo Móc khoá + Sticker</p>
                    <p className="text-[11px] text-slate-400">
                      Tự động đổi khi hết Bờm (trừ 1 R2 + 1 R1)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-900/70 p-3">
                  <RewardStickerIcon kind="stamp" emoji="💮" size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Con dấu tham gia của BTC</p>
                    <p className="text-[11px] text-slate-400">
                      Tự động áp dụng khi hết toàn bộ quà vật lý
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: QUESTION BANK */}
        {activeTab === "questions" && (
          <section className="glass-card relative rounded-3xl p-6 space-y-4">
            <FestiveCardTrim variant="panel" accentColor="#38BDF8" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-base font-extrabold text-white">
                  Ngân hàng câu hỏi · {questions.length} câu
                </h2>
                <p className="text-xs text-slate-400">
                  Mọi thay đổi được ghi Audit Log và áp dụng ngay cho người chơi mới
                </p>
              </div>
              <select
                value={qMajorFilter}
                onChange={(e) => setQMajorFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                {MAJORS.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {qStatusMsg && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200">
                {qStatusMsg}
              </div>
            )}

            {editingQuestion && (
              <form
                onSubmit={handleSaveQuestion}
                className="rounded-2xl border border-sky-400/50 bg-slate-900/90 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-sky-300">
                    Chỉnh sửa câu {editingQuestion.id}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(null)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={editingQuestion.question}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, question: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white"
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  {editingQuestion.options.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const next = [...editingQuestion.options];
                        next[idx] = e.target.value;
                        setEditingQuestion({ ...editingQuestion, options: next });
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Đáp án đúng (0=A, 1=B, 2=C, 3=D)
                    </label>
                    <select
                      value={editingQuestion.correctIndex}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          correctIndex: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value={0}>0 (Phương án A)</option>
                      <option value={1}>1 (Phương án B)</option>
                      <option value={2}>2 (Phương án C)</option>
                      <option value={3}>3 (Phương án D)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Giải thích vui
                    </label>
                    <input
                      type="text"
                      value={editingQuestion.explanation}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          explanation: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  Lưu thay đổi vào DB
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-bold text-sky-400">
                        {q.id} · {difficultyLabel(q.difficulty)}
                      </span>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        {q.question}
                      </p>
                    </div>
                    {can("questions:write") && (
                      <button
                        type="button"
                        onClick={() => setEditingQuestion(q)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-sky-400 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Sửa
                      </button>
                    )}
                  </div>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2 text-xs">
                    {q.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg px-2.5 py-1 ${
                          idx === q.correctIndex
                            ? "bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-400/30"
                            : "bg-slate-800/60 text-slate-400"
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-amber-200/80">
                    💡 {q.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: RBAC USERS */}
        {activeTab === "users" && can("users:manage") && (
          <div className="grid gap-6 lg:grid-cols-5">
            <form
              onSubmit={handleCreateUser}
              className="glass-card rounded-3xl p-5 space-y-3 lg:col-span-2"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-sky-400" />
                <h2 className="text-sm font-extrabold text-white">
                  Tạo tài khoản BTC mới
                </h2>
              </div>

              <input
                type="text"
                required
                placeholder="Tên đăng nhập (VD: ctv_noel1)"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Tên hiển thị (VD: Cộng tác viên Quầy 1)"
                value={newUser.displayName}
                onChange={(e) =>
                  setNewUser({ ...newUser, displayName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <select
                value={newUser.role}
                onChange={(e) =>
                  setNewUser({
                    ...newUser,
                    role: e.target.value as "admin" | "staff" | "viewer",
                  })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                <option value="staff">Staff (Quét QR phát quà + Sửa tồn kho)</option>
                <option value="viewer">Viewer (Chỉ xem thống kê)</option>
                <option value="admin">Admin (Toàn quyền hệ thống)</option>
              </select>
              <input
                type="password"
                required
                placeholder="Mật khẩu mạnh (≥8 ký tự, Hoa, thường, số, ký tự đặc biệt)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              />

              {userMsg && (
                <p
                  className={`text-xs font-semibold ${
                    userMsg.ok ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {userMsg.text}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Tạo tài khoản
              </button>
            </form>

            <section className="glass-card rounded-3xl p-5 lg:col-span-3">
              <h2 className="mb-3 text-sm font-extrabold text-white">
                Danh sách tài khoản hệ thống ({usersList.length})
              </h2>
              <div className="space-y-2.5">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/70 bg-slate-900/70 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{u.displayName}</span>
                        <span className="font-mono text-slate-400">@{u.username}</span>
                        <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                          {u.role}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Đăng nhập gần nhất: {u.lastLoginAt || "Chưa đăng nhập"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={u.id === user.id}
                      onClick={() => handleToggleUserActive(u)}
                      className={`rounded-lg px-3 py-1 font-bold disabled:opacity-40 cursor-pointer ${
                        u.isActive
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                          : "bg-red-500/20 text-red-300 border border-red-400/40"
                      }`}
                    >
                      {u.isActive ? "Đang hoạt động" : "Đã khóa"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: AUDIT LOGS & SYSTEM DIAGNOSTICS */}
        {activeTab === "system" && can("audit:read") && (
          <div className="space-y-6">
            <section className="glass-card rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Database className="h-5 w-5 text-emerald-400" />
                  <div>
                    <h2 className="text-sm font-extrabold text-white">
                      Trạng thái Hệ thống &amp; Cơ sở dữ liệu
                    </h2>
                    <p className="text-xs text-slate-400">
                      {health
                        ? `${health.database.engine} • Schema v${health.database.schemaVersion} • ${health.database.counts.questions} câu hỏi • ${health.database.counts.submissions} lượt chơi`
                        : "Đang kiểm tra /api/health/ready..."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href="/api/openapi"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-sky-300 hover:border-sky-400"
                  >
                    <FileJson className="h-4 w-4" /> OpenAPI 3.1 JSON
                  </a>
                  <a
                    href="/api/health/ready"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-emerald-300 hover:border-emerald-400"
                  >
                    <Activity className="h-4 w-4" /> Health Ready Probe
                  </a>
                  {can("backup:export") && (
                    <a
                      href="/api/admin/backup"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                    >
                      <Download className="h-4 w-4" /> Tải Backup DB (JSON)
                    </a>
                  )}
                </div>
              </div>
            </section>

            <section className="glass-card rounded-3xl p-5">
              <h3 className="mb-3 text-sm font-extrabold text-white">
                Nhật ký Kiểm toán Bảo mật &amp; Vận hành (Audit Logs)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400">
                      <th className="py-2 pr-3">Thời gian</th>
                      <th className="py-2 pr-3">Tài khoản</th>
                      <th className="py-2 pr-3">Hành động</th>
                      <th className="py-2 pr-3">Đối tượng</th>
                      <th className="py-2 pr-3">IP / Trace ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 font-mono text-slate-400">
                          {log.createdAt}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-white">
                          {log.actor}{" "}
                          <span className="text-[10px] text-sky-400">
                            ({log.actorRole})
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-amber-300">
                          {log.action}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-200">
                          {log.target}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-400">
                          {log.ip} {log.requestId ? `• ${log.requestId}` : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
