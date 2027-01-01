import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/contexts/AppContext";
import { AppShell } from "@/components/streamtr/AppShell";
import Home from "./pages/streamtr/Home";
import Detail from "./pages/streamtr/Detail";

const Player = lazy(() => import("./pages/streamtr/Player"));
const PlayerTest = lazy(() => import("./pages/streamtr/PlayerTest"));
const Search = lazy(() => import("./pages/streamtr/Search"));
const Listem = lazy(() => import("./pages/streamtr/Listem"));
const Browse = lazy(() => import("./pages/streamtr/Browse"));
const TagPage = lazy(() => import("./pages/streamtr/TagPage"));
const Archives = lazy(() => import("./pages/streamtr/Archives"));
const InfoPage = lazy(() => import("./pages/streamtr/InfoPage"));
const LegalNotice = lazy(() => import("./pages/streamtr/LegalNotice"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppProvider>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/giris" element={<Navigate to="/" replace />} />
              <Route path="/eposta-kontrol" element={<Navigate to="/" replace />} />
              <Route path="/profiller" element={<Navigate to="/" replace />} />
              <Route path="/player-test" element={<PlayerTest />} />
              <Route element={<AppShell />}>
                <Route path="/izle/:id" element={<Player />} />
                <Route path="/" element={<Home />} />
                <Route path="/video/:id" element={<Detail />} />
                <Route path="/icerik/:id" element={<Detail />} />
                <Route path="/etiket/:slug" element={<TagPage />} />
                <Route path="/arsivler" element={<Archives />} />
                <Route path="/ara" element={<Search />} />
                <Route path="/listem" element={<Listem />} />
                <Route path="/turkce" element={<Browse />} />
                <Route path="/amator" element={<Browse />} />
                <Route path="/trend" element={<Browse />} />
                <Route path="/yeni" element={<Browse />} />
                <Route path="/rehber" element={<Navigate to="/" replace />} />
                <Route path="/rehber/:slug" element={<Navigate to="/" replace />} />
                <Route path="/diziler" element={<Navigate to="/amator" replace />} />
                <Route path="/filmler" element={<Navigate to="/turkce" replace />} />
                <Route path="/reklam-iletisim" element={<InfoPage />} />
                <Route path="/hakkimizda" element={<InfoPage />} />
                <Route path="/gizlilik" element={<InfoPage />} />
                <Route path="/yasal-uyari" element={<LegalNotice />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AppProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
