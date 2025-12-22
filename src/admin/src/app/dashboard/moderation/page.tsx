"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { moderationApi } from "@/lib/api";
import { formatDate, getInitials } from "@/lib/utils";
import {
  Shield,
  AlertTriangle,
  Ban,
  XCircle,
  Trash2,
  RefreshCw,
  FileWarning,
  MessageSquareX,
} from "lucide-react";
import type { ModerationAction } from "@/types";

const actionTypeConfig: Record<string, { icon: any; color: string; label: string }> = {
  WARNING: { icon: AlertTriangle, color: "text-yellow-600 bg-yellow-100", label: "Warning" },
  CONTENT_REMOVAL: { icon: Trash2, color: "text-orange-600 bg-orange-100", label: "Content Removed" },
  TEMPORARY_SUSPENSION: { icon: XCircle, color: "text-orange-600 bg-orange-100", label: "Suspended" },
  PERMANENT_BAN: { icon: Ban, color: "text-red-600 bg-red-100", label: "Banned" },
  ACCOUNT_RESTRICTION: { icon: Shield, color: "text-blue-600 bg-blue-100", label: "Restricted" },
  LISTING_HIDE: { icon: FileWarning, color: "text-yellow-600 bg-yellow-100", label: "Listing Hidden" },
  LISTING_DELETE: { icon: Trash2, color: "text-red-600 bg-red-100", label: "Listing Deleted" },
  MESSAGE_DELETE: { icon: MessageSquareX, color: "text-muted-foreground bg-muted", label: "Message Deleted" },
};

export default function ModerationPage() {
  const [actions, setActions] = useState<ModerationAction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const fetchActions = async () => {
    setIsLoading(true);
    try {
      const params: any = {
        page: pagination.page,
        limit: pagination.limit,
      };

      const response = await moderationApi.getActions(params);
      if (response.success) {
        let data = response.data || [];
        if (typeFilter !== "all") {
          data = data.filter((a: ModerationAction) => a.actionType === typeFilter);
        }
        setActions(data);
        if (response.pagination) {
          setPagination((prev) => ({
            ...prev,
            total: response.pagination.total,
            totalPages: response.pagination.totalPages,
          }));
        }
      }
    } catch (error) {
      console.error("Failed to fetch moderation actions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActions();
  }, [pagination.page, typeFilter]);

  const stats = {
    total: actions.length,
    warnings: actions.filter((a) => a.actionType === "WARNING").length,
    suspensions: actions.filter((a) => a.actionType === "TEMPORARY_SUSPENSION").length,
    bans: actions.filter((a) => a.actionType === "PERMANENT_BAN").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Moderation History</h1>
          <p className="text-muted-foreground">
            View all moderation actions taken on the platform
          </p>
        </div>
        <Button onClick={fetchActions} variant="outline">
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-blue-100">
                <Shield className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Actions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-yellow-100">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.warnings}</p>
                <p className="text-sm text-muted-foreground">Warnings</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-orange-100">
                <XCircle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.suspensions}</p>
                <p className="text-sm text-muted-foreground">Suspensions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-red-100">
                <Ban className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.bans}</p>
                <p className="text-sm text-muted-foreground">Bans</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Action Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="WARNING">Warnings</SelectItem>
                <SelectItem value="CONTENT_REMOVAL">Content Removal</SelectItem>
                <SelectItem value="TEMPORARY_SUSPENSION">Suspensions</SelectItem>
                <SelectItem value="PERMANENT_BAN">Bans</SelectItem>
                <SelectItem value="LISTING_HIDE">Listing Hidden</SelectItem>
                <SelectItem value="LISTING_DELETE">Listing Deleted</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Actions Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Target User</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Moderator</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading actions...
                    </div>
                  </TableCell>
                </TableRow>
              ) : actions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <Shield className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                    <p className="text-muted-foreground">No moderation actions found</p>
                  </TableCell>
                </TableRow>
              ) : (
                actions.map((action) => {
                  const config = actionTypeConfig[action.actionType] || {
                    icon: Shield,
                    color: "text-muted-foreground bg-muted",
                    label: action.actionType,
                  };
                  const Icon = config.icon;

                  return (
                    <TableRow key={action.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${config.color}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <Badge className={config.color}>{config.label}</Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {action.targetUser ? getInitials(action.targetUser.fullName) : "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">
                              {action.targetUser?.fullName || "Unknown"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {action.targetUser?.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="max-w-xs truncate" title={action.reason}>
                          {action.reason}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-xs bg-purple-100 text-purple-700">
                              {action.moderator ? getInitials(action.moderator.fullName) : "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">
                            {action.moderator?.fullName || "System"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(action.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {actions.length} of {pagination.total} actions
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === pagination.totalPages}
              onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
