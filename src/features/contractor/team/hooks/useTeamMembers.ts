/** Load the company's permanent staff roster through owner-scoped server functions. */
import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { listTeamMembers } from "@/lib/team-members.functions";
import { useTeamScope } from "@/features/contractor/team/hooks/useTeamScope";
import {
  ownerTeamMember,
  saveTeam,
  teamMemberFromRecord,
  type TeamMember,
} from "@/features/contractor/team/team-store";

export function useTeamMembers(): {
  members: TeamMember[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
} {
  const { user, isLoading: authLoading } = useAuth();
  useTeamScope();
  const fetchTeam = useServerFn(listTeamMembers);
  const userId = user?.id && !user.id.startsWith("demo:") ? user.id : null;
  const query = useQuery({
    queryKey: ["contractor", "team-members", userId],
    enabled: !!userId,
    queryFn: async () => (await fetchTeam()).members,
  });

  const owner = useMemo(() => {
    const metadata = (user?.user_metadata ?? {}) as Record<string, unknown>;
    const name = String(metadata["legal_name"] ?? metadata["full_name"] ?? metadata["name"] ?? "");
    return ownerTeamMember(name, user?.email ?? "");
  }, [user]);

  const members = useMemo(
    () => [owner, ...(query.data ?? []).map(teamMemberFromRecord)],
    [owner, query.data],
  );

  // Cache only for the still-device-local activity tools; the roster itself is
  // always refreshed from Supabase and is never loaded from this cache.
  useEffect(() => {
    if (query.data) saveTeam(members);
  }, [members, query.data]);

  return {
    members,
    loading: authLoading || (!!userId && query.isPending),
    error: query.error instanceof Error ? query.error.message : query.error ? "Could not load staff." : null,
    refresh: async () => {
      await query.refetch();
    },
  };
}
