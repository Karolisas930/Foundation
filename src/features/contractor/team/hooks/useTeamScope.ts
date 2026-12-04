/** Keeps the local team roster scoped to the signed-in account. */
import { useEffect } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { setTeamScope } from "@/features/contractor/team/team-store";

export function useTeamScope() {
  const { user } = useAuth();
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const name = String(meta["legal_name"] ?? meta["full_name"] ?? meta["name"] ?? "");
  useEffect(() => {
    setTeamScope(user ? { id: user.id, name: name ? `${name} (Owner)` : "", email: user.email } : null);
  }, [user, name]);
}
