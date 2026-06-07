import { useMemo } from "react";
import {
  useListItems,
  useListOutwards,
  useGetStockByCategory,
  useGetMovementTrend,
  useListCategories,
  useListSuppliers,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ComposedChart,
  Line,
  Treemap,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";

const PALETTE = [
  "#f97316",
  "#0ea5e9",
  "#10b981",
  "#a855f7",
  "#eab308",
  "#ef4444",
  "#14b8a6",
  "#6366f1",
  "#ec4899",
  "#84cc16",
];

const STATUS_COLORS: Record<string, string> = {
  pending: "#eab308",
  dispatched: "#3b82f6",
  in_transit: "#6366f1",
  delivered: "#10b981",
  cancelled: "#ef4444",
};

const tooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "var(--radius)",
  color: "hsl(var(--foreground))",
  fontFamily: "var(--font-mono)",
  fontSize: 12,
};

const fmtUsd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

export default function Analytics() {
  const { data: items, isLoading: itemsLoading } = useListItems();
  const { data: outwards, isLoading: outwardsLoading } = useListOutwards();
  const { data: byCategory, isLoading: catLoading } = useGetStockByCategory();
  const { data: trend, isLoading: trendLoading } = useGetMovementTrend();
  const { data: categories } = useListCategories();
  const { data: suppliers } = useListSuppliers();

  const stockHealth = useMemo(() => {
    if (!items) return { healthy: 0, low: 0, out: 0, total: 0 };
    const total = items.length;
    const out = items.filter((i) => i.quantity === 0).length;
    const low = items.filter(
      (i) => i.quantity > 0 && i.quantity <= i.reorderLevel,
    ).length;
    const healthy = total - out - low;
    return { healthy, low, out, total };
  }, [items]);

  const stockHealthPie = useMemo(
    () => [
      { name: "Healthy", value: stockHealth.healthy, color: "#10b981" },
      { name: "Low Stock", value: stockHealth.low, color: "#eab308" },
      { name: "Out of Stock", value: stockHealth.out, color: "#ef4444" },
    ],
    [stockHealth],
  );

  const topQuantityItems = useMemo(() => {
    if (!items) return [];
    return [...items]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
      .map((i) => ({
        name: i.name.length > 22 ? i.name.slice(0, 22) + "…" : i.name,
        sku: i.sku,
        quantity: i.quantity,
      }));
  }, [items]);

  const outwardsByStatus = useMemo(() => {
    if (!outwards) return [];
    const counts: Record<string, number> = {};
    for (const o of outwards) counts[o.status] = (counts[o.status] ?? 0) + 1;
    return Object.entries(counts).map(([status, count]) => ({
      name: status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      value: count,
      key: status,
    }));
  }, [outwards]);

  const categoryTreemap = useMemo(() => {
    if (!byCategory) return [];
    return byCategory
      .filter((c) => c.totalValue > 0)
      .map((c, i) => ({
        name: c.categoryName,
        size: c.totalValue,
        items: c.itemCount,
        units: c.totalQuantity,
        fill: PALETTE[i % PALETTE.length],
      }));
  }, [byCategory]);

  const supplierContribution = useMemo(() => {
    if (!items || !suppliers) return [];
    const map = new Map<number, { name: string; value: number; count: number }>();
    for (const i of items) {
      if (i.supplierId == null) continue;
      const s = suppliers.find((x) => x.id === i.supplierId);
      if (!s) continue;
      const prev = map.get(s.id) ?? { name: s.name, value: 0, count: 0 };
      prev.value += i.unitPrice * i.quantity;
      prev.count += 1;
      map.set(s.id, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [items, suppliers]);

  const valueScatter = useMemo(() => {
    if (!items || !categories) return [];
    return items.map((i) => {
      const cat = categories.find((c) => c.id === i.categoryId);
      return {
        name: i.name,
        sku: i.sku,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        totalValue: i.unitPrice * i.quantity,
        category: cat?.name ?? "Uncategorized",
      };
    });
  }, [items, categories]);

  const radialHealth = useMemo(() => {
    const pct =
      stockHealth.total > 0
        ? Math.round((stockHealth.healthy / stockHealth.total) * 100)
        : 0;
    return [{ name: "Health", value: pct, fill: pct >= 70 ? "#10b981" : pct >= 40 ? "#eab308" : "#ef4444" }];
  }, [stockHealth]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight">
          Analytics
        </h1>
        <p className="text-muted-foreground">
          Multiple visual perspectives on your inventory, movements, and dispatches.
        </p>
      </div>

      {/* Row 1: stock health pie + radial gauge + status pie */}
      <div className="grid gap-6 md:grid-cols-3">
        <ChartCard title="Stock Health Distribution" subtitle="Items by stock status">
          {itemsLoading ? (
            <ChartSkeleton />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={stockHealthPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={105}
                  paddingAngle={2}
                  labelLine={false}
                  label={renderInsidePieLabel}
                >
                  {stockHealthPie.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={tooltipStyle} />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Inventory Health Score"
          subtitle={`${stockHealth.healthy} of ${stockHealth.total} items healthy`}
        >
          {itemsLoading ? (
            <ChartSkeleton />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <RadialBarChart
                innerRadius="65%"
                outerRadius="100%"
                data={radialHealth}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis
                  type="number"
                  domain={[0, 100]}
                  angleAxisId={0}
                  tick={false}
                />
                <RadialBar
                  background={{ fill: "hsl(var(--muted))" }}
                  dataKey="value"
                  cornerRadius={12}
                />
                <text
                  x="50%"
                  y="50%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={48}
                  fontWeight={900}
                  fill="hsl(var(--foreground))"
                  fontFamily="var(--font-mono)"
                >
                  {radialHealth[0].value}%
                </text>
                <text
                  x="50%"
                  y="65%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={11}
                  fill="hsl(var(--muted-foreground))"
                  letterSpacing={2}
                >
                  HEALTHY
                </text>
              </RadialBarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Outwards by Status" subtitle="Dispatch lifecycle">
          {outwardsLoading ? (
            <ChartSkeleton />
          ) : outwardsByStatus.length === 0 ? (
            <EmptyChart label="No dispatches yet" />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={outwardsByStatus}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={105}
                  labelLine={false}
                  label={renderInsidePieLabel}
                >
                  {outwardsByStatus.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={STATUS_COLORS[entry.key] ?? "#94a3b8"}
                    />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={tooltipStyle} />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Row 2: stacked bar (movement trend) full width */}
      <ChartCard
        title="Daily Stock Flow — Stacked"
        subtitle="Inward vs outward stacked over the last 30 days"
      >
        {trendLoading ? (
          <ChartSkeleton tall />
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart
              data={trend}
              margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="hsl(var(--border))"
              />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => format(new Date(v), "MMM d")}
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <RechartsTooltip
                contentStyle={tooltipStyle}
                labelFormatter={(v) => format(new Date(v), "MMM d, yyyy")}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar
                dataKey="inflow"
                stackId="flow"
                fill="#10b981"
                name="Inward"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="outflow"
                stackId="flow"
                fill="#f97316"
                name="Outward"
                radius={[4, 4, 0, 0]}
              />
              <Line
                type="monotone"
                dataKey="inflow"
                stroke="#059669"
                strokeWidth={2}
                dot={false}
                name="Inward trend"
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {/* Row 3: top quantity bar + treemap */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard
          title="Top 10 Items by Quantity"
          subtitle="Highest stock counts on hand"
        >
          {itemsLoading ? (
            <ChartSkeleton tall />
          ) : (
            <ResponsiveContainer width="100%" height={360}>
              <BarChart
                data={topQuantityItems}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  type="number"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  width={150}
                />
                <RechartsTooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => `${v} units`}
                />
                <Bar dataKey="quantity" radius={[0, 6, 6, 0]}>
                  {topQuantityItems.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Category Value Treemap"
          subtitle="Block size = total stock value"
        >
          {catLoading ? (
            <ChartSkeleton tall />
          ) : categoryTreemap.length === 0 ? (
            <EmptyChart label="No category data" />
          ) : (
            <ResponsiveContainer width="100%" height={360}>
              <Treemap
                data={categoryTreemap}
                dataKey="size"
                stroke="hsl(var(--background))"
                content={<TreemapNode />}
              >
                <RechartsTooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => fmtUsd(v)}
                />
              </Treemap>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Row 4: supplier horizontal bar + scatter */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard
          title="Inventory Value by Supplier"
          subtitle="Total stock value sourced from each supplier"
        >
          {itemsLoading ? (
            <ChartSkeleton tall />
          ) : supplierContribution.length === 0 ? (
            <EmptyChart label="No supplier data" />
          ) : (
            <ResponsiveContainer width="100%" height={360}>
              <BarChart
                data={supplierContribution}
                margin={{ top: 5, right: 20, left: 5, bottom: 60 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <RechartsTooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => fmtUsd(v)}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {supplierContribution.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Price vs Quantity Matrix"
          subtitle="Bubble size = total stock value"
        >
          {itemsLoading ? (
            <ChartSkeleton tall />
          ) : (
            <ResponsiveContainer width="100%" height={360}>
              <ScatterChart margin={{ top: 10, right: 20, left: 5, bottom: 30 }}>
                <CartesianGrid stroke="hsl(var(--border))" />
                <XAxis
                  type="number"
                  dataKey="unitPrice"
                  name="Unit Price"
                  unit="$"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  label={{
                    value: "Unit Price ($)",
                    position: "insideBottom",
                    offset: -10,
                    fill: "hsl(var(--muted-foreground))",
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="quantity"
                  name="Quantity"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  label={{
                    value: "Quantity",
                    angle: -90,
                    position: "insideLeft",
                    fill: "hsl(var(--muted-foreground))",
                    fontSize: 11,
                  }}
                />
                <ZAxis
                  type="number"
                  dataKey="totalValue"
                  range={[40, 400]}
                  name="Total Value"
                />
                <RechartsTooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={tooltipStyle}
                  formatter={(value: number, name: string) => {
                    if (name === "Unit Price") return `$${value.toFixed(2)}`;
                    if (name === "Total Value") return fmtUsd(value);
                    return value;
                  }}
                  labelFormatter={() => ""}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof valueScatter)[number];
                    return (
                      <div
                        style={tooltipStyle}
                        className="px-3 py-2 border rounded-md"
                      >
                        <div className="font-bold">{d.name}</div>
                        <div className="text-xs opacity-70">{d.sku}</div>
                        <div className="text-xs mt-1">
                          ${d.unitPrice.toFixed(2)} · {d.quantity} units
                        </div>
                        <div className="text-xs font-bold">
                          {fmtUsd(d.totalValue)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={valueScatter} fill="#f97316" fillOpacity={0.7} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

type PieLabelProps = {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  value?: number | string;
};

function renderInsidePieLabel(props: PieLabelProps) {
  const {
    cx = 0,
    cy = 0,
    midAngle = 0,
    innerRadius = 0,
    outerRadius = 0,
    value,
  } = props;
  const RAD = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + r * Math.cos(-midAngle * RAD);
  const y = cy + r * Math.sin(-midAngle * RAD);
  return (
    <text
      x={x}
      y={y}
      fill="#fff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={13}
      fontWeight={700}
      fontFamily="var(--font-mono)"
    >
      {value}
    </text>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="glass-card">
      <CardHeader className="pb-2">
        <CardTitle className="uppercase tracking-widest text-xs text-muted-foreground">
          {title}
        </CardTitle>
        {subtitle && (
          <p className="text-xs text-muted-foreground/70 font-mono">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ChartSkeleton({ tall }: { tall?: boolean }) {
  return <Skeleton className={tall ? "h-[320px] w-full" : "h-[260px] w-full"} />;
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">
      {label}
    </div>
  );
}

type TreemapNodeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  size?: number;
  fill?: string;
};

function TreemapNode(props: TreemapNodeProps) {
  const { x = 0, y = 0, width = 0, height = 0, name, size, fill } = props;
  const showLabel = width > 70 && height > 40;
  const showValue = width > 70 && height > 60;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{ fill, stroke: "hsl(var(--background))", strokeWidth: 2 }}
      />
      {showLabel && (
        <text
          x={x + 8}
          y={y + 20}
          fill="#fff"
          fontSize={12}
          fontWeight={700}
          style={{ pointerEvents: "none" }}
        >
          {name}
        </text>
      )}
      {showValue && size !== undefined && (
        <text
          x={x + 8}
          y={y + 38}
          fill="rgba(255,255,255,0.85)"
          fontSize={11}
          fontFamily="var(--font-mono)"
          style={{ pointerEvents: "none" }}
        >
          {fmtUsd(size)}
        </text>
      )}
    </g>
  );
}
