import { useState, useMemo } from "react";
import {
  useListOutwards,
  useCreateOutward,
  useUpdateOutwardStatus,
  useDeleteOutward,
  useListItems,
  getListOutwardsQueryKey,
  getListItemsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetRecentActivityQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Send,
  Search,
  Truck,
  MapPin,
  Phone,
  Mail,
  User,
  Hash,
  Trash2,
  Calendar,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const STATUSES = [
  "pending",
  "dispatched",
  "in_transit",
  "delivered",
  "cancelled",
] as const;

const statusStyles: Record<string, string> = {
  pending:
    "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border border-yellow-500/30",
  dispatched:
    "bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30",
  in_transit:
    "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border border-indigo-500/30",
  delivered:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30",
  cancelled:
    "bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30",
};

const statusLabel = (s: string) =>
  s.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

const outwardSchema = z.object({
  itemId: z.coerce.number().int().positive("Select an item"),
  quantity: z.coerce.number().int().min(1, "At least 1"),
  recipientName: z.string().min(1, "Recipient name is required"),
  recipientContact: z.string().optional().nullable(),
  recipientEmail: z
    .string()
    .email("Invalid email")
    .optional()
    .or(z.literal("")),
  recipientAddress: z.string().optional().nullable(),
  destination: z.string().optional().nullable(),
  carrier: z.string().optional().nullable(),
  trackingNumber: z.string().optional().nullable(),
  expectedDelivery: z.string().optional().nullable(),
  status: z.enum(STATUSES).default("pending"),
  note: z.string().optional().nullable(),
});

type OutwardFormValues = z.infer<typeof outwardSchema>;

export default function Outwards() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: outwards, isLoading } = useListOutwards({
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const { data: items } = useListItems();
  const createOutward = useCreateOutward();
  const updateOutward = useUpdateOutwardStatus();
  const deleteOutward = useDeleteOutward();

  const form = useForm<OutwardFormValues>({
    resolver: zodResolver(outwardSchema),
    defaultValues: {
      quantity: 1,
      recipientName: "",
      recipientContact: "",
      recipientEmail: "",
      recipientAddress: "",
      destination: "",
      carrier: "",
      trackingNumber: "",
      expectedDelivery: "",
      status: "pending",
      note: "",
    },
  });

  const filtered = useMemo(() => {
    if (!outwards) return [];
    const q = search.trim().toLowerCase();
    if (!q) return outwards;
    return outwards.filter(
      (o) =>
        o.recipientName.toLowerCase().includes(q) ||
        (o.itemName ?? "").toLowerCase().includes(q) ||
        (o.itemSku ?? "").toLowerCase().includes(q) ||
        (o.destination ?? "").toLowerCase().includes(q) ||
        (o.trackingNumber ?? "").toLowerCase().includes(q),
    );
  }, [outwards, search]);

  const stats = useMemo(() => {
    const list = outwards ?? [];
    return {
      total: list.length,
      pending: list.filter((o) => o.status === "pending").length,
      inTransit: list.filter(
        (o) => o.status === "dispatched" || o.status === "in_transit",
      ).length,
      delivered: list.filter((o) => o.status === "delivered").length,
      unitsShipped: list
        .filter((o) => o.status !== "cancelled")
        .reduce((sum, o) => sum + o.quantity, 0),
    };
  }, [outwards]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListOutwardsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
    queryClient.invalidateQueries({
      queryKey: getGetDashboardSummaryQueryKey(),
    });
    queryClient.invalidateQueries({
      queryKey: getGetRecentActivityQueryKey(),
    });
  };

  const openNewDialog = () => {
    form.reset({
      itemId: undefined as unknown as number,
      quantity: 1,
      recipientName: "",
      recipientContact: "",
      recipientEmail: "",
      recipientAddress: "",
      destination: "",
      carrier: "",
      trackingNumber: "",
      expectedDelivery: "",
      status: "pending",
      note: "",
    });
    setDialogOpen(true);
  };

  const onSubmit = async (data: OutwardFormValues) => {
    try {
      const item = items?.find((i) => i.id === data.itemId);
      if (item && data.quantity > item.quantity) {
        toast({
          title: "Insufficient stock",
          description: `Only ${item.quantity} unit(s) available for ${item.name}.`,
          variant: "destructive",
        });
        return;
      }

      await createOutward.mutateAsync({
        data: {
          itemId: data.itemId,
          quantity: data.quantity,
          recipientName: data.recipientName,
          recipientContact: data.recipientContact || null,
          recipientEmail: data.recipientEmail || null,
          recipientAddress: data.recipientAddress || null,
          destination: data.destination || null,
          carrier: data.carrier || null,
          trackingNumber: data.trackingNumber || null,
          expectedDelivery: data.expectedDelivery
            ? new Date(data.expectedDelivery).toISOString()
            : null,
          status: data.status,
          note: data.note || null,
        },
      });
      toast({ title: "Outward dispatch recorded" });
      setDialogOpen(false);
      invalidateAll();
    } catch (err) {
      toast({
        title: "Failed to record dispatch",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await updateOutward.mutateAsync({ id, data: { status: status as typeof STATUSES[number] } });
      toast({ title: `Status updated to ${statusLabel(status)}` });
      invalidateAll();
    } catch {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteOutward.mutateAsync({ id });
      toast({
        title: "Dispatch deleted",
        description: "Stock is not restored. Use a manual stock-in if needed.",
      });
      invalidateAll();
    } catch {
      toast({ title: "Failed to delete dispatch", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">
            Outwards
          </h1>
          <p className="text-muted-foreground">
            Items dispatched to recipients with full delivery details.
          </p>
        </div>
        <Button onClick={openNewDialog} className="gap-2 uppercase tracking-wider font-bold">
          <Plus className="h-4 w-4" /> New Dispatch
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="Total" value={stats.total} icon={Send} />
        <StatCard label="Pending" value={stats.pending} icon={Calendar} accent="text-yellow-600 dark:text-yellow-400" />
        <StatCard label="In Transit" value={stats.inTransit} icon={Truck} accent="text-blue-600 dark:text-blue-400" />
        <StatCard label="Delivered" value={stats.delivered} icon={MapPin} accent="text-emerald-600 dark:text-emerald-400" />
        <StatCard label="Units Shipped" value={stats.unitsShipped} icon={Hash} />
      </div>

      <div className="glass-card p-4 rounded-lg flex flex-col sm:flex-row gap-3 items-stretch sm:items-center border border-border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search recipient, item, destination, tracking..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {statusLabel(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="glass-card rounded-lg overflow-hidden border border-border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[160px]">Dispatch Date</TableHead>
              <TableHead>Item</TableHead>
              <TableHead className="text-right w-[80px]">Qty</TableHead>
              <TableHead>Recipient</TableHead>
              <TableHead>Destination</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead className="w-[170px]">Status</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(6)].map((_, i) => (
                <TableRow key={i}>
                  {[...Array(8)].map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                  <Send className="h-8 w-8 mx-auto mb-2 opacity-20" />
                  No dispatches yet. Record your first outward shipment to get started.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((o) => (
                <TableRow key={o.id} className="group">
                  <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                    <div>{format(new Date(o.dispatchDate), "MMM d, yyyy")}</div>
                    <div className="text-[10px] opacity-70">
                      {format(new Date(o.dispatchDate), "HH:mm")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{o.itemName ?? "—"}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {o.itemSku}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold">
                    {o.quantity}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      {o.recipientName}
                    </div>
                    {o.recipientContact && (
                      <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <Phone className="h-3 w-3" /> {o.recipientContact}
                      </div>
                    )}
                    {o.recipientEmail && (
                      <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <Mail className="h-3 w-3" /> {o.recipientEmail}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="max-w-[220px]">
                    {o.destination && (
                      <div className="text-sm flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                        <span>{o.destination}</span>
                      </div>
                    )}
                    {o.recipientAddress && (
                      <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {o.recipientAddress}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {o.trackingNumber ? (
                      <>
                        <div className="font-mono text-xs">{o.trackingNumber}</div>
                        {o.carrier && (
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">
                            {o.carrier}
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                    {o.expectedDelivery && (
                      <div className="text-[10px] text-muted-foreground mt-1">
                        ETA {format(new Date(o.expectedDelivery), "MMM d")}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={o.status}
                      onValueChange={(v) => handleStatusChange(o.id, v)}
                    >
                      <SelectTrigger className="h-8 px-2 border-0 bg-transparent hover:bg-muted/50 focus:ring-0">
                        <Badge
                          variant="outline"
                          className={`${statusStyles[o.status]} uppercase tracking-wider text-[10px] font-bold`}
                        >
                          {statusLabel(o.status)}
                        </Badge>
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {statusLabel(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this dispatch?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This removes the dispatch record only. The
                            previously deducted stock is not restored — record a
                            stock-in movement if you need to put it back.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(o.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-tight">
              Record New Dispatch
            </DialogTitle>
            <DialogDescription>
              Send items out to a recipient. Stock will be deducted automatically.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 pt-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="itemId"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Item</FormLabel>
                      <Select
                        onValueChange={(v) => field.onChange(Number(v))}
                        value={field.value ? String(field.value) : undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select item to dispatch" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {items?.map((i) => (
                            <SelectItem
                              key={i.id}
                              value={String(i.id)}
                              disabled={i.quantity === 0}
                            >
                              <span className="font-mono text-xs mr-2">
                                {i.sku}
                              </span>
                              {i.name}
                              <span className="text-muted-foreground ml-2 text-xs">
                                · {i.quantity} on hand
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" min={1} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="border-t pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Recipient
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="recipientName"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Recipient Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Full name or company" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipientContact"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="+1 (555) 555-0100"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipientEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="name@example.com"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipientAddress"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Shipping Address</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={2}
                            placeholder="Street, city, state, zip"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="destination"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Destination Reference</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Job site #122 / Branch office / Project name"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Shipping
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="carrier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Carrier</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="UPS / FedEx / Internal"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="trackingNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tracking Number</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="1Z999AA10123456784"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="expectedDelivery"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expected Delivery</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {statusLabel(s)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="note"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={2}
                            placeholder="Internal notes about this dispatch"
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createOutward.isPending}
                  className="uppercase tracking-wider font-bold"
                >
                  {createOutward.isPending ? "Recording..." : "Record Dispatch"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  accent?: string;
}) {
  return (
    <div className="glass-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <Icon className={`h-4 w-4 ${accent ?? "text-muted-foreground"}`} />
      </div>
      <div className={`mt-2 text-2xl font-black font-mono ${accent ?? ""}`}>
        {value}
      </div>
    </div>
  );
}
