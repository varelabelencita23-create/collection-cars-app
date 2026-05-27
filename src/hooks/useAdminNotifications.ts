/**
 * useAdminNotifications.ts
 *
 * Single source of truth for all admin notification counts.
 *
 * Aggregates:
 *   • pendingRequests  — seller requests with status = 'pending'
 *   • pendingReports   — reports with status = 'pending'
 *   • newSuggestions   — suggestions received after admin last visited that screen
 *
 * Design notes:
 *   • All three queries share the same queryKeys that the individual admin
 *     screens already use. React Query deduplicates them — consuming this hook
 *     from both _layout.tsx and profile.tsx does NOT double the network calls.
 *   • refetchInterval keeps the badge live without requiring any manual refresh.
 *   • lastSeenSuggestionsCount comes from the Zustand adminNotifStore so that
 *     when the admin visits the Suggestions screen and marks items as read,
 *     the layout badge updates immediately and reactively.
 *   • Each category is counted independently; reading one never clears another.
 */

import { useQuery } from '@tanstack/react-query';
import { sellerService } from '../services/seller.service';
import { reportsService } from '../services/reports.service';
import { suggestionsService } from '../services/suggestions.service';
import { useAdminNotifStore } from '../store/adminNotifStore';

export interface AdminNotifications {
  /** Seller requests with status === 'pending' */
  pendingRequests: number;
  /** Reports with status === 'pending' */
  pendingReports: number;
  /** Suggestions received since admin last visited the Suggestions screen */
  newSuggestions: number;
  /** Sum of all three — used for the tab-bar badge */
  total: number;
}

export function useAdminNotifications(): AdminNotifications {
  // Reactive: updates the moment the Suggestions screen marks items as read.
  const lastSeenSuggestionsCount = useAdminNotifStore(
    (s) => s.lastSeenSuggestionsCount,
  );

  // ── Seller requests ──────────────────────────────────────────────────────
  // Same queryKey as in requests.tsx → React Query shares the cached result.
  const { data: requestsData = [] } = useQuery({
    queryKey: ['sellerRequests'],
    queryFn: sellerService.getRequests,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  // ── Reports ──────────────────────────────────────────────────────────────
  // Same queryKey as in profile.tsx → shared, not duplicated.
  const { data: reportsData = [] } = useQuery({
    queryKey: ['adminReports'],
    queryFn: reportsService.getAll,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  // ── Suggestions ───────────────────────────────────────────────────────────
  // Same queryKey as in profile.tsx → shared, not duplicated.
  const { data: suggestionsData = [] } = useQuery({
    queryKey: ['adminSuggestions'],
    queryFn: suggestionsService.getAll,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  // ── Derived counts ────────────────────────────────────────────────────────
  const pendingRequests = (requestsData as any[]).filter(
    (r) => r.status === 'pending',
  ).length;

  const pendingReports = (reportsData as any[]).filter(
    (r) => r.status === 'pending',
  ).length;

  const totalSuggestions = (suggestionsData as any[]).length;
  // Guard against lastSeenCount > totalSuggestions (e.g. if suggestions were deleted).
  const newSuggestions = Math.max(0, totalSuggestions - lastSeenSuggestionsCount);

  const total = pendingRequests + pendingReports + newSuggestions;

  return { pendingRequests, pendingReports, newSuggestions, total };
}
