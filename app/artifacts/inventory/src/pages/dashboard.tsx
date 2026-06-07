import { 
  useGetDashboardSummary, 
  useGetLowStock, 
  useGetRecentActivity, 
  useGetStockByCategory, 
  useGetTopValueItems, 
  useGetMovementTrend 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, AlertTriangle, DollarSign, ListOrdered, Factory, Tags, BoxSelect } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from "recharts";

function StatCard({ title, value, icon: Icon, subtitle, loading, alert }: any) {
  return (
    <Card className="glass-card">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${alert ? 'text-destructive' : 'text-muted-foreground'}`} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-[100px]" />
        ) : (
          <div className={`text-3xl font-black tracking-tighter ${alert ? 'text-destructive' : ''}`}>{value}</div>
        )}
        <p className="text-xs text-muted-foreground mt-1 font-mono">{subtitle}</p>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: lowStock, isLoading: lowStockLoading } = useGetLowStock();
  const { data: recentActivity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: byCategory, isLoading: categoryLoading } = useGetStockByCategory();
  const { data: topValue, isLoading: topValueLoading } = useGetTopValueItems();
  const { data: trend, isLoading: trendLoading } = useGetMovementTrend();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight">Overview</h1>
        <p className="text-muted-foreground">System metrics and inventory health.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Items" 
          value={summary?.totalItems} 
          icon={Package} 
          subtitle={`${summary?.totalQuantity || 0} units in stock`}
          loading={summaryLoading} 
        />
        <StatCard 
          title="Total Value" 
          value={summary ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(summary.totalValue) : ''} 
          icon={DollarSign} 
          subtitle="Current inventory asset value"
          loading={summaryLoading} 
        />
        <StatCard 
          title="Alerts" 
          value={(summary?.lowStockCount || 0) + (summary?.outOfStockCount || 0)} 
          icon={AlertTriangle} 
          subtitle={`${summary?.outOfStockCount || 0} out of stock`}
          loading={summaryLoading}
          alert={(summary?.lowStockCount || 0) > 0 || (summary?.outOfStockCount || 0) > 0}
        />
        <StatCard 
          title="Network" 
          value={summary?.supplierCount} 
          icon={Factory} 
          subtitle={`${summary?.categoryCount || 0} categories tracked`}
          loading={summaryLoading} 
        />
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="md:col-span-4 glass-card">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">30-Day Movement Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {trendLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <Skeleton className="h-full w-full" />
              </div>
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), 'MMM d')}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      dy={10}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      dx={-10}
                    />
                    <RechartsTooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: 'var(--radius)',
                        color: 'hsl(var(--foreground))',
                        fontFamily: 'var(--font-mono)'
                      }}
                      labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy')}
                    />
                    <Area type="monotone" dataKey="inflow" stroke="hsl(var(--success))" strokeWidth={2} fillOpacity={1} fill="url(#colorIn)" name="Inward" />
                    <Area type="monotone" dataKey="outflow" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorOut)" name="Outward" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-3 glass-card">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground flex items-center justify-between">
              <span>Attention Required</span>
              <Badge variant="destructive" className="font-mono">{lowStock?.length || 0}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : lowStock && lowStock.length > 0 ? (
              <div className="space-y-4">
                {lowStock.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${item.quantity === 0 ? 'bg-destructive animate-pulse' : 'bg-warning'}`} />
                      <div>
                        <Link href={`/items/${item.id}`}>
                          <span className="font-medium hover:underline cursor-pointer">{item.name}</span>
                        </Link>
                        <div className="text-xs text-muted-foreground font-mono">{item.sku}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-sm">
                        {item.quantity} / {item.reorderLevel}
                      </div>
                      <div className="text-xs text-muted-foreground">Qty / Min</div>
                    </div>
                  </div>
                ))}
                {lowStock.length > 6 && (
                  <Link href="/items?lowStockOnly=true">
                    <Button variant="outline" className="w-full text-xs uppercase tracking-wider mt-2">View All {lowStock.length} Low Stock Items</Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-[250px] text-center text-muted-foreground">
                <BoxSelect className="h-10 w-10 mb-2 opacity-20" />
                <p>All stock levels optimal.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Top Value Items</CardTitle>
          </CardHeader>
          <CardContent>
            {topValueLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : topValue && topValue.length > 0 ? (
              <div className="space-y-4">
                {topValue.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="bg-muted p-2 rounded text-muted-foreground">
                        <DollarSign className="h-4 w-4" />
                      </div>
                      <div>
                        <Link href={`/items/${item.id}`}>
                          <span className="font-medium text-sm hover:underline cursor-pointer">{item.name}</span>
                        </Link>
                        <div className="text-xs text-muted-foreground font-mono">{item.sku}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold">${(item.unitPrice * item.quantity).toFixed(2)}</div>
                      <div className="text-xs text-muted-foreground">{item.quantity} units</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No items.</div>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recentActivity && recentActivity.length > 0 ? (
              <div className="space-y-4">
                {recentActivity.map((movement) => (
                  <div key={movement.id} className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={movement.type === 'in' ? 'default' : movement.type === 'out' ? 'secondary' : 'outline'}
                          className={
                            movement.type === 'in'
                              ? 'bg-success hover:bg-success/90 text-success-foreground uppercase tracking-wider text-[10px]'
                              : movement.type === 'out'
                              ? 'bg-primary hover:bg-primary/90 text-primary-foreground uppercase tracking-wider text-[10px]'
                              : 'uppercase tracking-wider text-[10px]'
                          }
                        >
                          {movement.type === 'in' ? 'Inward' : movement.type === 'out' ? 'Outward' : 'Adjusted'}
                        </Badge>
                        <Link href={`/items/${movement.itemId}`}>
                          <span className="font-medium text-sm hover:underline cursor-pointer">{movement.itemName || movement.itemSku}</span>
                        </Link>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {format(new Date(movement.createdAt), 'MMM d, yyyy h:mm a')}
                        {movement.note && <span className="ml-2 text-sidebar-foreground/60 italic">"{movement.note}"</span>}
                      </div>
                    </div>
                    <div className={`font-mono font-bold ${movement.type === 'in' ? 'text-success' : movement.type === 'out' ? 'text-primary' : ''}`}>
                      {movement.type === 'in' ? '+' : movement.type === 'out' ? '-' : ''}{movement.quantity}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No recent activity.</div>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Value by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <Skeleton className="h-full w-full" />
              </div>
            ) : byCategory && byCategory.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCategory} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" tickFormatter={(val) => `$${val/1000}k`} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis dataKey="categoryName" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} width={100} />
                    <RechartsTooltip 
                      formatter={(val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val)}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: 'var(--radius)',
                        color: 'hsl(var(--foreground))'
                      }}
                    />
                    <Bar dataKey="totalValue" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-[300px] text-center text-muted-foreground">
                <Tags className="h-10 w-10 mb-2 opacity-20" />
                <p>No category data available.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
