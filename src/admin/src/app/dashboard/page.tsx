"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { statsApi, reportsApi } from "@/lib/api";
import { formatRelativeTime, getStatusColor, getRiskColor } from "@/lib/utils";
import {
  Users,
  Package,
  Flag,
  Shield,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import type { DashboardStats, Report } from "@/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentReports, setRecentReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, reportsRes] = await Promise.all([
          statsApi.getDashboard(),
          reportsApi.getAll({ status: "PENDING", limit: 5 }),
        ]);
        
        if (statsRes.success) setStats(statsRes.data);
        if (reportsRes.success) setRecentReports(reportsRes.data || []);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const statCards = [
    {
      title: "Total Users",
      value: stats?.totalUsers || 0,
      change: `+${stats?.newUsersToday || 0} today`,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      title: "Active Listings",
      value: stats?.activeListings || 0,
      change: `${stats?.totalListings || 0} total`,
      icon: Package,
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      title: "Pending Reports",
      value: stats?.pendingReports || 0,
      change: "Requires attention",
      icon: Flag,
      color: "text-orange-600",
      bgColor: "bg-orange-100",
      urgent: (stats?.pendingReports || 0) > 0,
    },
    {
      title: "Actions Today",
      value: stats?.moderationActionsToday || 0,
      change: `${stats?.resolvedToday || 0} resolved`,
      icon: Shield,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-20 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Button asChild>
          <Link href="/dashboard/reports">
            View All Reports
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className={stat.urgent ? "border-orange-300" : ""}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {stat.change}
                  </p>
                </div>
                <div className={`p-3 rounded-full ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Reports */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-orange-500" />
              Pending Reports
            </CardTitle>
            <Link href="/dashboard/reports">
              <Button variant="ghost" size="sm">
                View all
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentReports.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500" />
                <p>All caught up! No pending reports.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentReports.map((report) => (
                  <Link
                    key={report.id}
                    href={`/dashboard/reports/${report.id}`}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-full ${getRiskColor(report.riskScore)}`}
                      >
                        {report.riskScore >= 70 ? (
                          <AlertTriangle className="h-4 w-4" />
                        ) : (
                          <Flag className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {report.type} Report
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {report.reason}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge className={getStatusColor(report.status)}>
                        {report.priority}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatRelativeTime(report.createdAt)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/dashboard/reports?status=PENDING">
              <Button variant="outline" className="w-full justify-start">
                <Clock className="mr-2 h-4 w-4 text-orange-500" />
                Review Pending Reports
                {(stats?.pendingReports || 0) > 0 && (
                  <Badge variant="destructive" className="ml-auto">
                    {stats?.pendingReports}
                  </Badge>
                )}
              </Button>
            </Link>
            <Link href="/dashboard/reports?priority=CRITICAL">
              <Button variant="outline" className="w-full justify-start">
                <AlertTriangle className="mr-2 h-4 w-4 text-red-500" />
                Critical Reports
              </Button>
            </Link>
            <Link href="/dashboard/users">
              <Button variant="outline" className="w-full justify-start">
                <Users className="mr-2 h-4 w-4 text-blue-500" />
                Manage Users
              </Button>
            </Link>
            <Link href="/dashboard/moderation">
              <Button variant="outline" className="w-full justify-start">
                <Shield className="mr-2 h-4 w-4 text-purple-500" />
                Moderation History
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
