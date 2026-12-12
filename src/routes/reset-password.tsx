import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import "@/components/tax-app.css";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ตั้งรหัสผ่านใหม่ — AI Tax Assistant" },
      { name: "description", content: "ตั้งรหัสผ่านใหม่สำหรับบัญชี AI Tax Assistant" },
      { property: "og:title", content: "ตั้งรหัสผ่านใหม่ — AI Tax Assistant" },
      { property: "og:description", content: "ตั้งรหัสผ่านใหม่สำหรับบัญชี AI Tax Assistant" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const nav = useNavigate();
  const [ok, setOk] = useState(false);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { setOk(window.location.hash.includes("type=recovery")); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { setMsg(error.message); return; }
    nav({ to: "/settings" });
  }
  return (
    <div className="auth-wrap"><div className="panel auth-card">
      <h1>ตั้งรหัสผ่านใหม่</h1>
      {!ok ? <p className="auth-note">ลิงก์ไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่จากหน้าเข้าสู่ระบบ</p> :
      <form onSubmit={submit} className="auth-form">
        <label>รหัสผ่านใหม่<input type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
        {msg && <p className="auth-err">{msg}</p>}
        <button className="primary-button">บันทึกรหัสผ่าน</button>
      </form>}
    </div></div>
  );
}
