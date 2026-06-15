import { useQuery } from '@tanstack/react-query';
import { sellerService } from '../services/seller.service';
import { reportsService } from '../services/reports.service';
import { suggestionsService } from '../services/suggestions.service';
import { useAdminNotifStore } from '../store/adminNotifStore';

export interface AdminNotifications {
  pendingRequests: number;
  pendingReports: number;
  newSuggestions: number;
  total: number;
}

export function useAdminNotifications(): AdminNotifications {
  const lastSeenSuggestionsCount = useAdminNotifStore((s) => s.lastSeenSuggestionsCount);
  const archivedSuggestionIds = useAdminNotifStore((s) => s.archivedSuggestionIds);
  const archivedReportIds = useAdminNotifStore((s) => s.archivedReportIds);

  const { data: requestsData = [] } = useQuery({
    queryKey: ['sellerRequests'],
    queryFn: sellerService.getRequests,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const { data: reportsData = [] } = useQuery({
    queryKey: ['adminReports'],
    queryFn: () => reportsService.getAll(),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const { data: suggestionsData = [] } = useQuery({
    queryKey: ['adminSuggestions'],
    queryFn: suggestionsService.getAll,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const pendingRequests = (requestsData as any[]).filter(
    (r) => r.status === 'pending',
  ).length;

  // Archived reports are excluded from the pending badge.
  const pendingReports = (reportsData as any[]).filter(
    (r) => r.status === 'pending' && !archivedReportIds.includes(r._id),
  ).length;

  // Only non-archived suggestions count toward the "new" badge.
  const activeSuggestionsCount = (suggestionsData as any[]).filter(
    (s) => !archivedSuggestionIds.includes(s._id),
  ).length;
  const newSuggestions = Math.max(0, activeSuggestionsCount - lastSeenSuggestionsCount);

  const total = pendingRequests + pendingReports + newSuggestions;

  return { pendingRequests, pendingReports, newSuggestions, total };
}
