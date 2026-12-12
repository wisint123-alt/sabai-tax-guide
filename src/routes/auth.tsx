import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import "@lovable.dev/cloud-auth-js/styles.css";
import "@/components/tax-app.css";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "เข้าสู่ระบบ — AI Tax Assistant" },
      { name: "description", content: "เข้าสู่ระบบเพื่อบันทึกข้อมูลภาษีของคุณข้ามอุปกรณ์ (ไม่บังคับ)" },
      { property: "og:title", content: "เข้าสู่ระบบ — AI Tax Assistant" },
      { property: "og:description", content: "เข้าสู่ระบบเพื่อบันทึกข้อมูลภาษีของคุณข้ามอุปกรณ์ (ไม่บังคับ)" },
    ],
  }),
  component: AuthPage,
});

const G = () => (
  <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.560-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.450 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.770 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
        nav({ to: "/settings" });
      } else if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        setMsg({ kind: "ok", text: "สมัครแล้ว กรุณาเปิดอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ" });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setMsg({ kind: "ok", text: "ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว" });
      }
    } catch (err) {
      setMsg({ kind: "err", text: err instanceof Error ? err.message : "เกิดข้อผิดพลาด ลองใหม่อีกครั้ง" });
    } finally { setBusy(false); }
  }

  async function social(p: "google" | "lovable") {
    setMsg(null);
    const r = await lovable.auth.signInWithOAuth(p, { redirect_uri: window.location.origin });
    if (r.error) { setMsg({ kind: "err", text: "เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง" }); return; }
    if (r.redirected) return;
    nav({ to: "/settings" });
  }

  return (
    <div className="auth-wrap">
      <div className="panel auth-card">
        <h1>{mode === "up" ? "สมัครสมาชิก" : mode === "forgot" ? "ลืมรหัสผ่าน" : "เข้าสู่ระบบ"}</h1>
        <p className="auth-note">ไม่บังคับ — ใช้งานได้โดยไม่ต้องเข้าสู่ระบบ เข้าสู่ระบบเพื่อบันทึกข้อมูลไว้ในบัญชีและเปิดจากเครื่องอื่นได้ ห้ามกรอกเลขประจำตัวผู้เสียภาษีหรือเลขบัญชีธนาคาร</p>
        {mode !== "forgot" && <div className="auth-social">
          <button type="button" className="google-btn" onClick={() => social("google")}><G /><span>Continue with Google</span></button>
          <button type="button" className="lovable-auth-button" onClick={() => social("lovable")}>Continue with Lovable</button>
          <div className="auth-or">หรือใช้อีเมล</div>
        </div>}
        <form onSubmit={submit} className="auth-form">
          <label>อีเมล<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          {mode !== "forgot" && <label>รหัสผ่าน<input type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === "up" ? "new-password" : "current-password"} /></label>}
          {msg && <p className={msg.kind === "ok" ? "auth-ok" : "auth-err"} role="status">{msg.text}</p>}
          <button className="primary-button" disabled={busy}>{busy ? "กำลังดำเนินการ…" : mode === "up" ? "สมัครสมาชิก" : mode === "forgot" ? "ส่งลิงก์" : "เข้าสู่ระบบ"}</button>
        </form>
        <div className="auth-links">
          {mode !== "in" && <button type="button" onClick={() => setMode("in")}>มีบัญชีแล้ว? เข้าสู่ระบบ</button>}
          {mode !== "up" && <button type="button" onClick={() => setMode("up")}>ยังไม่มีบัญชี? สมัครสมาชิก</button>}
          {mode === "in" && <button type="button" onClick={() => setMode("forgot")}>ลืมรหัสผ่าน</button>}
          <Link to="/">กลับหน้าแรก</Link>
        </div>
      </div>
    </div>
  );
}
