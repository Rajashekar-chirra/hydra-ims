import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import { AuthProvider, useAuth } from "@/lib/auth-context";

import Dashboard from "@/pages/dashboard";
import Items from "@/pages/items";
import ItemForm from "@/pages/items/form";
import ItemDetail from "@/pages/items/detail";
import Categories from "@/pages/categories";
import Suppliers from "@/pages/suppliers";
import Movements from "@/pages/movements";
import Outwards from "@/pages/outwards";
import Analytics from "@/pages/analytics";

// BUG FIX: token is injected into every fetch via a custom queryClient fetcher
function createQueryClient(getToken: () => string | null) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        queryFn: async ({ queryKey }) => {
          const [url] = queryKey as string[];
          const token = getToken();
          const res = await fetch(url, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error ?? `HTTP ${res.status}`);
          }
          return res.json();
        },
      },
    },
  });
}

function AuthenticatedApp() {
  const { user, token } = useAuth();

  // Re-create queryClient when token changes (login/logout)
  const queryClient = createQueryClient(() => token);

  if (!user) {
    return <LoginPage />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Layout>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/items" component={Items} />
              <Route path="/items/new" component={ItemForm} />
              <Route path="/items/:id" component={ItemDetail} />
              <Route path="/items/:id/edit" component={ItemForm} />
              <Route path="/categories" component={Categories} />
              <Route path="/suppliers" component={Suppliers} />
              <Route path="/movements" component={Movements} />
              <Route path="/outwards" component={Outwards} />
              <Route path="/analytics" component={Analytics} />
              <Route component={NotFound} />
            </Switch>
          </Layout>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  );
}

export default App;
