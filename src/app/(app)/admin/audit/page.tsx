'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type { AuditLogView, Page } from '@/lib/types';
import { AdminGate } from '@/components/admin/admin-gate';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminAuditPage() {
  return (
    <AdminGate>
      <AuditList />
    </AdminGate>
  );
}

function AuditList() {
  const [action, setAction] = useState('');
  const [success, setSuccess] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<AuditLogView> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.admin.listAuditLogs({
          page,
          limit: 25,
          action: action || undefined,
          success:
            success === 'all' ? undefined : success === 'true' ? true : false,
        });
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : 'Could not load audit logs.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, action, success]);

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Input
          placeholder="Filter by action (e.g. users)…"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
            setLoading(true);
          }}
        />
        <Select
          value={success}
          onValueChange={(value) => {
            setSuccess(value);
            setPage(1);
            setLoading(true);
          }}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All outcomes</SelectItem>
            <SelectItem value="true">Success</SelectItem>
            <SelectItem value="false">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : data && data.page.length > 0 ? (
        <>
          <ul className="grid gap-2">
            {data.page.map((log) => (
              <li key={log.id}>
                <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-sm">{log.action}</p>
                    <p className="text-xs text-muted-foreground">
                      {log.targetType}
                      {log.targetId ? ` / ${log.targetId}` : ''}
                      {log.actorUserId ? ` · actor ${log.actorUserId}` : ''}
                      {log.ip ? ` · ${log.ip}` : ''}
                    </p>
                  </div>
                  <Badge variant={log.success ? 'default' : 'destructive'}>
                    {log.statusCode}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <Button
                variant="outline"
                size="sm"
                disabled={!data.pagination.hasPrevious}
                onClick={() => {
                  setPage(page - 1);
                  setLoading(true);
                }}
              >
                <ChevronLeft />
                Previous
              </Button>
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!data.pagination.hasNext}
                onClick={() => {
                  setPage(page + 1);
                  setLoading(true);
                }}
              >
                Next
                <ChevronRight />
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No audit entries match the current filters.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
