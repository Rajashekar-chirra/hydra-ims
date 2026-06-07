import { useState } from "react";
import { useParams, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetItem, 
  useListMovements,
  useCreateMovement,
  getGetItemQueryKey,
  getListMovementsQueryKey,
  getGetDashboardSummaryQueryKey,
  getListItemsQueryKey,
  getGetLowStockQueryKey,
  getGetRecentActivityQueryKey,
  getGetMovementTrendQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Edit, ArrowDownToLine, ArrowUpFromLine, Package, MapPin, Tag, Truck, History } from "lucide-react";
import { format } from "date-fns";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const movementSchema = z.object({
  type: z.enum(["in", "out", "adjustment"]),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  note: z.string().optional(),
});

export default function ItemDetail() {
  const params = useParams();
  const id = parseInt(params.id!);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [movementDialogOpen, setMovementDialogOpen] = useState(false);

  const { data: item, isLoading: itemLoading } = useGetItem(id, {
    query: { enabled: !!id, queryKey: getGetItemQueryKey(id) }
  });

  const { data: movements, isLoading: movementsLoading } = useListMovements({ itemId: id }, {
    query: { enabled: !!id, queryKey: getListMovementsQueryKey({ itemId: id }) }
  });

  const createMovement = useCreateMovement();

  const form = useForm<z.infer<typeof movementSchema>>({
    resolver: zodResolver(movementSchema),
    defaultValues: { type: "in", quantity: 1, note: "" },
  });

  const onSubmitMovement = async (data: z.infer<typeof movementSchema>) => {
    try {
      await createMovement.mutateAsync({
        data: { itemId: id, ...data }
      });
      toast({ title: "Movement recorded successfully" });
      setMovementDialogOpen(false);
      form.reset();
      
      queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListMovementsQueryKey({ itemId: id }) });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetLowStockQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetMovementTrendQueryKey() });
    } catch (error) {
      toast({ title: "Failed to record movement", variant: "destructive" });
    }
  };

  if (itemLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-64 md:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!item) return <div>Item not found</div>;

  const isLowStock = item.quantity <= item.reorderLevel;
  const isOutOfStock = item.quantity === 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/items">
            <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-black tracking-tight">{item.name}</h1>
              {isOutOfStock ? (
                <Badge variant="destructive" className="uppercase font-bold tracking-wider">Out of Stock</Badge>
              ) : isLowStock ? (
                <Badge variant="outline" className="bg-warning text-warning-foreground border-warning uppercase font-bold tracking-wider">Low Stock</Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground font-mono mt-1">{item.sku}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={movementDialogOpen} onOpenChange={setMovementDialogOpen}>
            <DialogTrigger asChild>
              <Button className="font-bold tracking-wider uppercase">
                <ArrowDownToLine className="mr-2 h-4 w-4" /> Record Movement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record Stock Movement</DialogTitle>
                <DialogDescription>Update inventory levels for {item.name}</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmitMovement)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="in">Stock In (+)</SelectItem>
                            <SelectItem value="out">Stock Out (-)</SelectItem>
                            <SelectItem value="adjustment">Adjustment</SelectItem>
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
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="note"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Note (Optional)</FormLabel>
                        <FormControl><Textarea placeholder="Reason for movement..." {...field} value={field.value || ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="submit" disabled={createMovement.isPending}>Save Movement</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          <Link href={`/items/${item.id}/edit`}>
            <Button variant="outline" size="icon"><Edit className="h-4 w-4" /></Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Item Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Tag className="h-3 w-3" /> Category</div>
                  <div className="font-medium">{item.categoryName || "Uncategorized"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Truck className="h-3 w-3" /> Supplier</div>
                  <div className="font-medium">{item.supplierName || "No Supplier"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><MapPin className="h-3 w-3" /> Location</div>
                  <div className="font-medium">{item.location || "Not specified"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Package className="h-3 w-3" /> Created</div>
                  <div className="font-medium text-sm">{format(new Date(item.createdAt), "MMM d, yyyy")}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-xs text-muted-foreground mb-1">Description</div>
                  <div className="text-sm bg-muted/30 p-3 rounded-md border border-border/50 min-h-[80px]">
                    {item.description || <span className="text-muted-foreground italic">No description provided.</span>}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground flex items-center gap-2">
                <History className="h-4 w-4" /> Movement History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {movementsLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : movements && movements.length > 0 ? (
                <div className="space-y-4">
                  {movements.map((movement) => (
                    <div key={movement.id} className="flex items-center justify-between border-b border-border/50 pb-4 last:border-0 last:pb-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant={movement.type === 'in' ? 'default' : movement.type === 'out' ? 'secondary' : 'outline'}
                            className={movement.type === 'in' ? 'bg-success hover:bg-success/90 text-success-foreground' : ''}
                          >
                            {movement.type.toUpperCase()}
                          </Badge>
                          <span className="text-sm font-medium">{format(new Date(movement.createdAt), 'MMM d, yyyy h:mm a')}</span>
                        </div>
                        {movement.note && <div className="text-sm text-muted-foreground mt-1 italic">"{movement.note}"</div>}
                      </div>
                      <div className={`font-mono font-black text-lg ${movement.type === 'in' ? 'text-success' : movement.type === 'out' ? 'text-primary' : ''}`}>
                        {movement.type === 'in' ? '+' : movement.type === 'out' ? '-' : ''}{movement.quantity}
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 text-center">
                    <Link href={`/movements?itemId=${item.id}`}>
                      <Button variant="link" className="text-xs uppercase tracking-wider">View Full Log</Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No movement history.</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="glass-card bg-primary text-primary-foreground border-none">
            <CardHeader className="pb-2">
              <CardTitle className="uppercase tracking-widest text-sm text-primary-foreground/80">Current Stock</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2">
                <span className="text-6xl font-black tracking-tighter">{item.quantity}</span>
                <span className="text-xl mb-1 text-primary-foreground/80 font-mono">units</span>
              </div>
              <div className="mt-4 bg-black/20 p-3 rounded-md">
                <div className="flex justify-between text-sm mb-1">
                  <span>Reorder Level</span>
                  <span className="font-mono font-bold">{item.reorderLevel}</span>
                </div>
                <div className="w-full bg-black/20 rounded-full h-2 mt-2">
                  <div 
                    className={`h-2 rounded-full ${item.quantity <= item.reorderLevel ? 'bg-red-500' : 'bg-white'}`} 
                    style={{ width: `${Math.min(100, (item.quantity / Math.max(1, item.reorderLevel * 2)) * 100)}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Valuation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Unit Price</div>
                  <div className="text-2xl font-mono font-bold">${item.unitPrice.toFixed(2)}</div>
                </div>
                <div className="pt-4 border-t border-border">
                  <div className="text-xs text-muted-foreground mb-1">Total Asset Value</div>
                  <div className="text-3xl font-mono font-black">${(item.unitPrice * item.quantity).toFixed(2)}</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {item.imageUrl && (
            <Card className="glass-card overflow-hidden">
              <div className="aspect-square bg-muted">
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
