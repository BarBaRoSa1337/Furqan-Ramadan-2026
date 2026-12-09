import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Home from '@/pages/home';
import Roadmap from '@/pages/roadmap';
import Intro from '@/pages/intro';
import AyahPage from '@/pages/ayah';
import Mastery from '@/pages/mastery';
import Settings from '@/pages/settings';
import Privacy from '@/pages/privacy';
import Terms from '@/pages/terms';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/surah/:chapterNumber/intro" component={Intro} />
        <Route path="/surah/:chapterNumber/ayah/:verseNumber" component={AyahPage} />
        <Route path="/surah/:chapterNumber/mastery" component={Mastery} />
        <Route path="/surah/:chapterNumber" component={Roadmap} />
        <Route path="/settings" component={Settings} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/terms" component={Terms} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ScrollTop() {
  const [location] = useLocation();
  return <span key={location} ref={() => window.scrollTo({ top: 0 })} hidden />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <ScrollTop />
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
