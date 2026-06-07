import { useState } from "react";
import { Link } from "wouter";
import { 
  useListItems, 
  useListCategories, 
  useListSuppliers,
  useDeleteItem,
  useCreateMovement,
  getListItemsQueryKey,
  getGetLowStockQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetRecentActivityQueryKey,
  getGetStockByCategoryQueryKey,
  getGetTopValueItemsQueryKey,
  getListMovementsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Plus, MoreHorizontal, Eye, Edit, Trash2, ArrowDownToLine, ArrowUpFromLine, Search, FilterX 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useLocation } from "wouter";

export default function Items() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialSearch = searchParams.get("search") || "";
  const initialLowStock = searchParams.get("lowStockOnly") === "true";

  const [search, setSearch] = useState(initialSearch);
  const [categoryId, setCategoryId] = useState<string>("all");
  const [supplierId, setSupplierId] = useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = useState(initialLowStock);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: items, isLoading } = useListItems({
    search: search || undefined,
    categoryId: categoryId !== "all" ? parseInt(categoryId) : undefined,
    supplierId: supplierId !== "all" ? parseInt(supplierId) : undefined,
    lowStockOnly: lowStockOnly || undefined
  });

  const { data: categories } = useListCategories();
  const { data: suppliers } = useListSuppliers();

  const deleteItem = useDeleteItem();
  const createMovement = useCreateMovement();

  const handleDelete = async (id: number) => {
    try {
      await deleteItem.mutateAsync({ id });
      toast({ title: "Item deleted successfully" });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
    } catch (error) {
      toast({ title: "Failed to delete item", variant: "destructive" });
    }
  };

  const handleQuickMovement = async (itemId: number, type: "in" | "out", quantity: number) => {
    try {
      await createMovement.mutateAsync({
        data: { itemId, type, quantity, note: `Quick stock ${type}` }
      });
      toast({ title: `Stock ${type} successful` });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetLowStockQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListMovementsQueryKey() });
    } catch (error) {
      toast({ title: `Failed to record stock ${type}`, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Inventory</h1>
          <p className="text-muted-foreground">Manage all your stock items.</p>
        </div>
        <Link href="/items/new">
          <Button className="font-bold tracking-wider uppercase">
            <Plus className="mr-2 h-4 w-4" /> New Item
          </Button>
        </Link>
      </div>

      <div className="glass-card p-4 rounded-lg flex flex-col sm:flex-row gap-4 items-end sm:items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search SKU or Name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 font-mono"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-[140px] sm:w-[180px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={supplierId} onValueChange={setSupplierId}>
            <SelectTrigger className="w-[140px] sm:w-[180px]">
              <SelectValue placeholder="Supplier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Suppliers</SelectItem>
              {suppliers?.map(s => (
                <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center space-x-2 bg-muted/50 p-2 rounded-md border border-border">
            <Switch id="low-stock" checked={lowStockOnly} onCheckedChange={setLowStockOnly} />
            <Label htmlFor="low-stock" className="text-xs uppercase tracking-wider font-bold cursor-pointer">Low Stock</Label>
          </div>
          {(search || categoryId !== "all" || supplierId !== "all" || lowStockOnly) && (
            <Button variant="ghost" size="icon" onClick={() => {
              setSearch("");
              setCategoryId("all");
              setSupplierId("all");
              setLowStockOnly(false);
            }}>
              <FilterX className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="glass-card rounded-lg overflow-hidden border border-border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[100px]">SKU</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Category</TableHead>
              <TableHead className="hidden lg:table-cell">Supplier</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Price</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Total</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-8 ml-auto" /></TableCell>
                  <TableCell className="text-right hidden sm:table-cell"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                  <TableCell className="text-right hidden sm:table-cell"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : items && items.length > 0 ? (
              items.map((item) => (
                <TableRow key={item.id} className="group">
                  <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/items/${item.id}`} className="hover:underline hover:text-primary transition-colors">
                      {item.name}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-sm">{item.categoryName || "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">{item.supplierName || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={item.quantity === 0 ? "destructive" : item.quantity <= item.reorderLevel ? "outline" : "secondary"} 
                           className={`font-mono ${item.quantity > 0 && item.quantity <= item.reorderLevel ? 'bg-warning text-warning-foreground border-warning' : ''}`}>
                      {item.quantity}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm hidden sm:table-cell">
                    ${item.unitPrice.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm hidden sm:table-cell">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-[160px]">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <Link href={`/items/${item.id}`}>
                          <DropdownMenuItem className="cursor-pointer"><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem>
                        </Link>
                        <Link href={`/items/${item.id}/edit`}>
                          <DropdownMenuItem className="cursor-pointer"><Edit className="mr-2 h-4 w-4" /> Edit Item</DropdownMenuItem>
                        </Link>
                        <DropdownMenuSeparator />
                        
                        <Dialog>
                          <DialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer text-success"><ArrowDownToLine className="mr-2 h-4 w-4" /> Stock In (1)</DropdownMenuItem>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Quick Stock In</DialogTitle>
                              <DialogDescription>Add 1 unit to {item.name} ({item.sku})</DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                              <Button onClick={() => handleQuickMovement(item.id, "in", 1)}>Confirm Stock In</Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>

                        <Dialog>
                          <DialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={item.quantity === 0} className="cursor-pointer text-primary"><ArrowUpFromLine className="mr-2 h-4 w-4" /> Stock Out (1)</DropdownMenuItem>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Quick Stock Out</DialogTitle>
                              <DialogDescription>Remove 1 unit from {item.name} ({item.sku})</DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                              <Button variant="destructive" onClick={() => handleQuickMovement(item.id, "out", 1)}>Confirm Stock Out</Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>

                        <DropdownMenuSeparator />
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive cursor-pointer">
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete {item.name}. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(item.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  No items found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
