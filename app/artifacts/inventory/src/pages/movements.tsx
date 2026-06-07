import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  useListMovements,
  useListItems
} from "@workspace/api-client-react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight, Calendar } from "lucide-react";
import { format } from "date-fns";

export default function Movements() {
  const searchParams = new URLSearchParams(window.location.search);
  const initialItemId = searchParams.get("itemId") || "all";
  const [itemId, setItemId] = useState<string>(initialItemId);

  const { data: movements, isLoading } = useListMovements({
    itemId: itemId !== "all" ? parseInt(itemId) : undefined,
    limit: 100 // generous limit for the view
  });

  const { data: items } = useListItems();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Movement Log</h1>
          <p className="text-muted-foreground">History of all stock ins, outs, and adjustments.</p>
        </div>
      </div>

      <div className="glass-card p-4 rounded-lg flex flex-col sm:flex-row gap-4 items-center border border-border">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <ArrowLeftRight className="h-5 w-5 text-muted-foreground" />
          <span className="font-bold uppercase tracking-wider text-sm">Filter by Item:</span>
        </div>
        <Select value={itemId} onValueChange={setItemId}>
          <SelectTrigger className="w-full sm:w-[300px]">
            <SelectValue placeholder="All Items" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Items</SelectItem>
            {items?.map(i => (
              <SelectItem key={i.id} value={i.id.toString()}>{i.sku} - {i.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="glass-card rounded-lg overflow-hidden border border-border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[180px]">Date & Time</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(10)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full max-w-[200px]" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : movements && movements.length > 0 ? (
              movements.map((m) => (
                <TableRow key={m.id} className="group">
                  <TableCell className="font-mono text-sm text-muted-foreground whitespace-nowrap">
                    {format(new Date(m.createdAt), "MMM d, yyyy HH:mm")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={m.type === 'in' ? 'default' : m.type === 'out' ? 'secondary' : 'outline'}
                      className={
                        m.type === 'in'
                          ? 'bg-success hover:bg-success/90 text-success-foreground uppercase tracking-wider text-[10px]'
                          : m.type === 'out'
                          ? 'bg-primary hover:bg-primary/90 text-primary-foreground uppercase tracking-wider text-[10px]'
                          : 'uppercase tracking-wider text-[10px]'
                      }
                    >
                      {m.type === 'in' ? 'Inward' : m.type === 'out' ? 'Outward' : 'Adjusted'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Link href={`/items/${m.itemId}`} className="hover:underline font-medium">
                      {m.itemName || "Unknown Item"}
                    </Link>
                    <div className="text-xs text-muted-foreground font-mono">{m.itemSku}</div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-md truncate">
                    {m.note ? <span className="italic">"{m.note}"</span> : "—"}
                  </TableCell>
                  <TableCell className={`text-right font-mono font-bold text-lg ${m.type === 'in' ? 'text-success' : m.type === 'out' ? 'text-primary' : ''}`}>
                    {m.type === 'in' ? '+' : m.type === 'out' ? '-' : ''}{m.quantity}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  <Calendar className="h-8 w-8 mx-auto mb-2 opacity-20" />
                  No movements found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
