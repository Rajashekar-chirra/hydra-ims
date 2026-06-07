import { useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetItem, 
  useCreateItem, 
  useUpdateItem, 
  useListCategories, 
  useListSuppliers,
  getGetItemQueryKey,
  getListItemsQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save } from "lucide-react";
import { Link } from "wouter";

const itemSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().nullable(),
  categoryId: z.coerce.number().optional().nullable(),
  supplierId: z.coerce.number().optional().nullable(),
  unitPrice: z.coerce.number().min(0, "Price must be >= 0"),
  quantity: z.coerce.number().min(0, "Quantity must be >= 0"),
  reorderLevel: z.coerce.number().min(0, "Reorder level must be >= 0"),
  location: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
});

type ItemFormValues = z.infer<typeof itemSchema>;

export default function ItemForm() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const isNew = !params.id || params.id === "new";
  const itemId = isNew ? 0 : parseInt(params.id!);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useListCategories();
  const { data: suppliers } = useListSuppliers();
  const { data: item, isLoading } = useGetItem(itemId, { 
    query: { enabled: !isNew, queryKey: getGetItemQueryKey(itemId) } 
  });

  const createItem = useCreateItem();
  const updateItem = useUpdateItem();

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      sku: "",
      name: "",
      description: "",
      categoryId: null,
      supplierId: null,
      unitPrice: 0,
      quantity: 0,
      reorderLevel: 5,
      location: "",
      imageUrl: "",
    },
  });

  useEffect(() => {
    if (item && !isNew) {
      form.reset({
        sku: item.sku,
        name: item.name,
        description: item.description,
        categoryId: item.categoryId,
        supplierId: item.supplierId,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        reorderLevel: item.reorderLevel,
        location: item.location,
        imageUrl: item.imageUrl,
      });
    }
  }, [item, isNew, form]);

  const onSubmit = async (data: ItemFormValues) => {
    try {
      if (isNew) {
        const newItem = await createItem.mutateAsync({ data });
        toast({ title: "Item created successfully" });
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        setLocation(`/items/${newItem.id}`);
      } else {
        await updateItem.mutateAsync({ id: itemId, data });
        toast({ title: "Item updated successfully" });
        queryClient.invalidateQueries({ queryKey: getGetItemQueryKey(itemId) });
        queryClient.invalidateQueries({ queryKey: getListItemsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        setLocation(`/items/${itemId}`);
      }
    } catch (error) {
      toast({ title: `Failed to ${isNew ? "create" : "update"} item`, variant: "destructive" });
    }
  };

  if (!isNew && isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Link href={isNew ? "/items" : `/items/${itemId}`}>
          <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">{isNew ? "New Item" : "Edit Item"}</h1>
          <p className="text-muted-foreground">{isNew ? "Add a new product to inventory." : `Updating details for ${item?.name}`}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Basic Info</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl><Input className="font-mono" placeholder="PROD-001" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input placeholder="Product Name" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea placeholder="Detailed description..." {...field} value={field.value || ""} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Classification & Sourcing</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value?.toString() || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories?.map((c) => (
                          <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="supplierId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supplier</FormLabel>
                    <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value?.toString() || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select supplier" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {suppliers?.map((s) => (
                          <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Warehouse Location</FormLabel>
                    <FormControl><Input placeholder="e.g. Aisle 4, Shelf B" {...field} value={field.value || ""} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="uppercase tracking-widest text-sm text-muted-foreground">Stock & Pricing</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Quantity</FormLabel>
                    <FormControl><Input type="number" className="font-mono" {...field} disabled={!isNew} title={!isNew ? "Record a movement to change quantity" : undefined} /></FormControl>
                    {isNew && <p className="text-xs text-muted-foreground mt-1">Initial stock level.</p>}
                    {!isNew && <p className="text-xs text-muted-foreground mt-1">Use movement log to change.</p>}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reorderLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reorder Level</FormLabel>
                    <FormControl><Input type="number" className="font-mono" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unitPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit Price ($)</FormLabel>
                    <FormControl><Input type="number" step="0.01" className="font-mono" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Link href={isNew ? "/items" : `/items/${itemId}`}>
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
            <Button type="submit" className="font-bold tracking-wider uppercase" disabled={createItem.isPending || updateItem.isPending}>
              <Save className="mr-2 h-4 w-4" /> Save Item
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
