"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="btn btn-ghost !min-h-10 !px-4 !text-[0.64rem]"
    >
      <LogOut className="h-4 w-4 text-gold" aria-hidden />
      {busy ? "Выходим…" : "Выйти"}
    </button>
  );
}
