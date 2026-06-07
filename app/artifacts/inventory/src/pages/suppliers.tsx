import { useState } from "react";
import { 
  useListSuppliers, 
  useCreateSupplier, 
  useUpdateSupplier, 
  useDeleteSupplier,
  getListSuppliersQueryKey,
  getListItemsQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { Plus, Edit, Trash2, Factory, User, Mail, Phone, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const supplierSchema = z.object({
  name: z.string().min(1, "Name is required"),
  contactName: z.string().optional().nullable(),
  email: z.string().email("Invalid email").optional().or(z.literal("")).nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

type SupplierFormValues = z.infer<typeof supplierSchema>;

export default function Suppliers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: suppliers, isLoading } = useListSuppliers();
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: { name: "", contactName: "", email: "", phone: "", address: "" },
  });

  const openNewDialog = () => {
    setEditingId(null);
    form.reset({ name: "", contactName: "", email: "", phone: "", address: "" });
    setDialogOpen(true);
  };

  const openEditDialog = (supplier: any) => {
    setEditingId(supplier.id);
    form.reset({ 
      name: supplier.name, 
      contactName: supplier.contactName || "", 
      email: supplier.email || "", 
      phone: supplier.phone || "", 
      address: supplier.address || "" 
    });
    setDialogOpen(true);
  };

  const onSubmit = async (data: SupplierFormValues) => {
    try {
      if (editingId) {
        await updateSupplier.mutateAsync({ id: editingId, data });
        toast({ title: "Supplier updated" });
      } else {
        await createSupplier.mutateAsync({ data });
        toast({ title: "Supplier created" });
      }
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: getListSuppliersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
    } catch (error) {
      toast({ title: "Operation failed", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteSupplier.mutateAsync({ id });
      toast({ title: "Supplier deleted" });
      queryClient.invalidateQueries({ queryKey: getListSuppliersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
    } catch (error) {
      toast({ title: "Failed to delete supplier", description: "It may be in use by items.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Suppliers</h1>
          <p className="text-muted-foreground">Manage vendors and contact information.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNewDialog} className="font-bold tracking-wider uppercase">
              <Plus className="mr-2 h-4 w-4" /> New Supplier
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Supplier" : "Create Supplier"}</DialogTitle>
              <DialogDescription>Vendor details and contact information.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl><Input placeholder="Acme Corp" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="contactName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Person</FormLabel>
                        <FormControl><Input placeholder="Jane Doe" {...field} value={field.value || ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl><Input placeholder="555-0123" {...field} value={field.value || ""} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl><Input type="email" placeholder="contact@acme.com" {...field} value={field.value || ""} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl><Input placeholder="123 Industrial Pkwy..." {...field} value={field.value || ""} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createSupplier.isPending || updateSupplier.isPending}>
                    {editingId ? "Save Changes" : "Create Supplier"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          [...Array(6)].map((_, i) => (
            <Card key={i} className="glass-card">
              <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-8 w-full mt-4" />
              </CardContent>
            </Card>
          ))
        ) : suppliers && suppliers.length > 0 ? (
          suppliers.map((supplier) => (
            <Card key={supplier.id} className="glass-card group hover:border-primary/50 transition-colors flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Factory className="h-5 w-5 text-primary" />
                  {supplier.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="space-y-3 text-sm flex-1">
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <User className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{supplier.contactName || "No contact person"}</span>
                  </div>
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="font-mono">{supplier.phone || "—"}</span>
                  </div>
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{supplier.email || "—"}</span>
                  </div>
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{supplier.address || "—"}</span>
                  </div>
                </div>
                
                <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-border/50">
                  <Button variant="ghost" size="sm" onClick={() => openEditDialog(supplier)}>
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-4 w-4 mr-1" /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {supplier.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. Ensure no items are currently linked to this supplier.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(supplier.id)} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-12 text-center text-muted-foreground glass-card rounded-xl border border-dashed border-border">
            <Factory className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No suppliers recorded.</p>
            <Button variant="link" onClick={openNewDialog}>Add your first supplier</Button>
          </div>
        )}
      </div>
    </div>
  );
}
