import { useEffect, useState, useRef, useCallback, lazy, Suspense, type ReactNode } from "react";
import { PlanLimitDialog } from "@/components/PlanLimitDialog";
const ReactMarkdownLazy = lazy(() => import("react-markdown").then(m => ({ default: m.default })));
import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { DashboardBackground } from "@/components/DashboardBackground";
import { Stepper } from "@/components/Layout/Stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ContextBar } from "@/components/ContextBar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PageErrorFallback } from "@/components/PageErrorFallback";
import { BackendStatusBanner } from "@/components/BackendStatusBanner";
import { TrialBanner, PaywallGate } from "@/components/PaywallGate";
import { useFounderStore } from "@/store/founderStore";
import { withGtagPage } from "@/lib/analytics-url";
import { isDemoEmail } from "@/lib/demo";
import { captureFirstTouchAttribution, rememberFirstTouchFromSearch, withIncomingSearch } from "@/lib/attribution";
import { initPostHog, identifyUser, resetUser, trackPageView, trackEvent } from "@/lib/posthog";
import { SessionRecordingSync } from "@/components/SessionRecordingSync";
import { initXAds } from "@/lib/xads";
import { Bell, Sun, AlertTriangle, Clock, Sparkles, DollarSign, Flame, Timer, BarChart3, Send, Command, Loader2, FlaskConical, User, Settings, LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { api } from "@/api/client";
import { useFinancialMetrics } from "@/hooks/useFinancialMetrics";
import { formatCurrencyAbbrev } from "@/lib/utils";
import GlobalLoadingBar from "@/components/GlobalLoadingBar";
import { AskAIButton } from "@/components/AskAIButton";
import { SampleDataBanner } from "@/components/sample-data/SampleDataBanner";

import { CookieConsent } from "@/components/CookieConsent";
import { Breadcrumbs } from "@/components/Breadcrumbs";
const AuthPage = lazy(() => import("@/pages/auth"));
// Lazy, like every other page. This one being a static import is what put
// recharts — the whole charting library — into the entry bundle that every
// visitor downloads, including someone who clicked an ad for the free runway
// calculator and never touches a chart.
const SimulateV2Page = lazy(() => import("@/pages/simulate-v2"));
const SharedSimulationPage = lazy(() =>
  import("@/pages/simulate-v2").then((m) => ({ default: m.SharedSimulationPage })),
);
const AuthCallback = lazy(() => import("@/pages/auth-callback"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password"));
const VerifyEmailPage = lazy(() => import("@/pages/verify-email"));
const UnsubscribePage = lazy(() => import("@/pages/unsubscribe"));
const PrivacyPolicyPage = lazy(() => import("@/pages/privacy"));
const TermsOfServicePage = lazy(() => import("@/pages/terms"));
const RefundPolicyPage = lazy(() => import("@/pages/refund-policy"));
const OnboardingPage = lazy(() => import("@/pages/onboarding"));
const OverviewPage = lazy(() => import("@/pages/overview"));
const TruthScanPage = lazy(() => import("@/pages/truth-scan"));
const ScenariosPage = lazy(() => import("@/pages/scenarios"));
const SimulateWorkspace = lazy(() => import("@/pages/simulate-workspace"));
const DecisionsPage = lazy(() => import("@/pages/decisions"));
const CopilotPage = lazy(() => import("@/pages/copilot"));
const DataInputPage = lazy(() => import("@/pages/data-input"));
const IntegrationsPage = lazy(() => import("@/pages/integrations"));
const AlertsPage = lazy(() => import("@/pages/alerts"));
const TemplatesPage = lazy(() => import("@/pages/templates"));
const DataVerificationPage = lazy(() => import("@/pages/data-verification"));
const NotFound = lazy(() => import("@/pages/not-found"));
const DemoRedirectPage = lazy(() => import("@/pages/demo-redirect"));
const AdminDashboard = lazy(() => import("@/pages/admin/index"));
const AdminUsers = lazy(() => import("@/pages/admin/users"));
const AdminCompanies = lazy(() => import("@/pages/admin/companies"));
const AdminBilling = lazy(() => import("@/pages/admin/billing"));
const AdminMetrics = lazy(() => import("@/pages/admin/metrics"));
const AdminLoginHistory = lazy(() => import("@/pages/admin/login-history"));
const AdminActivity = lazy(() => import("@/pages/admin/activity"));
const AdminInvites = lazy(() => import("@/pages/admin/invites"));
const AdminEmailTemplates = lazy(() => import("@/pages/admin/email-templates"));
const AdminEmailTracking = lazy(() => import("@/pages/admin/email-tracking"));
const AdminLoginPage = lazy(() => import("@/pages/admin/login"));
const AdminLLMAudit = lazy(() => import("@/pages/admin/llm-audit"));
const AdminEvals = lazy(() => import("@/pages/admin/evals"));
const AiGovernancePage = lazy(() => import("@/pages/admin/ai-governance"));
const AdminTeam = lazy(() => import("@/pages/admin/team"));
const AdminSystemTools = lazy(() => import("@/pages/admin/system-tools"));
const LeadGenAdmin = lazy(() => import("@/pages/admin/lead-gen"));
const AdminGrowth = lazy(() => import("@/pages/admin/growth"));
import { AdminLayout } from "@/components/admin/AdminLayout";
const OwnerConsole = lazy(() => import("@/pages/owner-console"));
const FundraisingPage = lazy(() => import("@/pages/fundraising"));
const CapTablePage = lazy(() => import("@/pages/cap-table"));
const InvestorRoomPage = lazy(() => import("@/pages/investor-room"));
const KPIBoardPage = lazy(() => import("@/pages/kpi-board"));
const ConnectorMarketplacePage = lazy(() => import("@/pages/connector-marketplace"));
const DashboardsPage = lazy(() => import("@/pages/dashboards"));
const DashboardBuilderPage = lazy(() => import("@/pages/dashboard-builder"));
const MetricCatalogPage = lazy(() => import("@/pages/metric-catalog"));
const SuggestedMetricsPage = lazy(() => import("@/pages/suggested-metrics"));
const DocsPage = lazy(() => import("@/pages/docs"));
const MessagingPage = lazy(() => import("@/pages/messaging"));
const JournalPage = lazy(() => import("@/pages/journal"));
const GoalsPage = lazy(() => import("@/pages/goals"));
const HiringPlannerPage = lazy(() => import("@/pages/hiring-planner"));
const ProfitPage = lazy(() => import("@/pages/profit"));
const SharedScenarioPage = lazy(() => import("@/pages/shared-scenario"));
const QAFrontPage = lazy(() => import("@/pages/qa"));
const PricingPage = lazy(() => import("@/pages/pricing"));
const AIGraphicsPage = lazy(() => import("@/pages/ai-graphics"));
const DocGeneratorPage = lazy(() => import("@/pages/doc-generator"));
const DigitalTwinPage = lazy(() => import("@/pages/digital-twin"));
const CompetitionPage = lazy(() => import("@/pages/competition"));
const IntelligenceGraphPage = lazy(() => import("@/pages/intelligence-graph"));
const SurvivalSimulatorPage = lazy(() => import("@/pages/survival-simulator"));
const SettingsPage = lazy(() => import("@/pages/settings"));
const BillingPage = lazy(() => import("@/pages/billing"));
const LandingPage = lazy(() => import("@/pages/landing"));
const MarketingFeaturesPage = lazy(() => import("@/pages/marketing-features"));
const AboutPage = lazy(() => import("@/pages/about"));
const ComparePage = lazy(() => import("@/pages/compare"));
const ProductPage = lazy(() => import("@/pages/product"));
const CustomersPage = lazy(() => import("@/pages/customers"));
const UseCasesPage = lazy(() => import("@/pages/use-cases"));
const HowItWorksPage = lazy(() => import("@/pages/how-it-works"));
const AlternativesPage = lazy(() => import("@/pages/alternatives"));
const SignupPage = lazy(() => import("@/pages/signup"));
const SecurityPage = lazy(() => import("@/pages/security"));
const ContactPage = lazy(() => import("@/pages/contact"));
const BlogPage = lazy(() => import("@/pages/blog"));
const RunwayByIndustryPage = lazy(() => import("@/pages/runway-by-industry"));
const IndustryLandingPage = lazy(() => import("@/pages/industry-landing"));
const EmbedSurvivalPage = lazy(() => import("@/pages/embed-survival"));
const FAQPage = lazy(() => import("@/pages/faq"));
const DemoPage = lazy(() => import("@/pages/demo"));
const RunwayCalculatorPage = lazy(() => import("@/pages/runway-calculator"));
const DefaultAlivePage = lazy(() => import("@/pages/default-alive"));
const BurnMultiplePage = lazy(() => import("@/pages/burn-multiple"));
const DilutionPage = lazy(() => import("@/pages/dilution"));
const LtvCacPage = lazy(() => import("@/pages/ltv-cac"));
const D2cContributionMarginPage = lazy(() => import("@/pages/d2c-contribution-margin"));
const ToolsIndexPage = lazy(() => import("@/pages/tools-index"));
const VsRunwayCalculatorVsSpreadsheetPage = lazy(() => import("@/pages/vs-runway-calculator-vs-spreadsheet"));
const AiCfoPage = lazy(() => import("@/pages/ai-cfo"));

function AuthenticatedRoute({ component: Component, allowWithoutCompany = false }: { component: React.ComponentType; allowWithoutCompany?: boolean }) {
  const user = useFounderStore((s) => s.user);
  const currentCompany = useFounderStore((s) => s.currentCompany);

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (!allowWithoutCompany && !currentCompany) {
    return <Redirect to="/onboarding" />;
  }

  // Wrap authenticated routes with page-level error boundary
  return (
    <ErrorBoundary
      fallback={(error, reset) => (
        <PageErrorFallback
          error={error}
          reset={reset}
          pageName="Page"
        />
      )}
      onError={(error, info) => {
        console.error('Authenticated Route Error:', error);
        console.error('Component Stack:', info.componentStack);
      }}
    >
      <Component />
    </ErrorBoundary>
  );
}

function GatedRoute({ component: Component, feature }: { component: React.ComponentType; feature: string }) {
  const user = useFounderStore((s) => s.user);
  const currentCompany = useFounderStore((s) => s.currentCompany);

  if (!user) return <Redirect to="/auth" />;
  if (!currentCompany) return <Redirect to="/onboarding" />;

  return (
    <ErrorBoundary
      fallback={(error, reset) => <PageErrorFallback error={error} reset={reset} pageName="Page" />}
      onError={(error, info) => {
        console.error('Gated Route Error:', error);
        console.error('Component Stack:', info.componentStack);
      }}
    >
      <PaywallGate feature={feature}>
        <Component />
      </PaywallGate>
    </ErrorBoundary>
  );
}

function AdminRoute({ component: Component }: { component: React.ComponentType }) {
  const user = useFounderStore((s) => s.user);
  const setUser = useFounderStore((s) => s.setUser);
  const isAdmin = useFounderStore((s) => s.isAdmin);
  const [loading, setLoading] = useState(!user?.role);
  const [accessDenied, setAccessDenied] = useState(false);
  
  useEffect(() => {
    if (user && !user?.role) {
      api.admin.me()
        .then((data) => {
          if (user) {
            setUser({ ...user, role: data.role });
          }
          setLoading(false);
          if (!data.is_admin) {
            setAccessDenied(true);
          }
        })
        .catch(() => {
          setLoading(false);
          setAccessDenied(true);
        });
    } else {
      setLoading(false);
      if (user?.role && !isAdmin()) {
        setAccessDenied(true);
      }
    }
  }, [user, user?.role]);

  // Identify user for Analytics & Remarketing when already logged in
  useEffect(() => {
    if (user?.id && user?.email) {
      if ((window as any).gtag) {
        (window as any).gtag('config', 'G-NJKW0TGC4C', withGtagPage({ user_id: String(user.id) }));
      }
    }
  }, [user]);

  
  if (!user) {
    return <Redirect to="/admin/login" />;
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-muted-foreground">Checking access...</div>
      </div>
    );
  }
  
  if (accessDenied) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background gap-4">
        <div className="text-2xl font-bold text-destructive">Access Denied</div>
        <p className="text-muted-foreground">You don't have permission to access the admin console.</p>
        <a href="/admin/login" className="text-primary hover:underline">Go to Admin Login</a>
      </div>
    );
  }

  // Wrap admin routes with error boundary
  return (
    <ErrorBoundary
      fallback={(error, reset) => (
        <PageErrorFallback
          error={error}
          reset={reset}
          pageName="Admin Panel"
        />
      )}
      onError={(error, info) => {
        console.error('Admin Route Error:', error);
        console.error('Component Stack:', info.componentStack);
      }}
    >
      <AdminLayout>
        <Component />
      </AdminLayout>
    </ErrorBoundary>
  );
}

function PublicOrAuthHome() {
  const user = useFounderStore((s) => s.user);
  const currentCompany = useFounderStore((s) => s.currentCompany);

  if (user && currentCompany) {
    return <Redirect to="/overview" />;
  }

  if (user && !currentCompany) {
    return <Redirect to="/onboarding" />;
  }

  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <LandingPage />
    </Suspense>
  );
}

// /register and /join land on the register form at /signup. The query string
// comes with them (UTM tags, industry, invite) and is copied into the
// first-touch store when that store is still empty. /signup itself is the
// form, not a redirect to /auth.
function RedirectToSignupKeepingSearch() {
  const search = typeof window === "undefined" ? "" : window.location.search;
  rememberFirstTouchFromSearch(search);
  return <Redirect to={withIncomingSearch("/signup", search)} />;
}

function Router() {
  return (
    <SessionRecordingSync>
    <ErrorBoundary
      onError={(error) => {
        // Log to console with context
        console.error('Router Error:', error);
      }}
    >
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <Switch>
        <Route path="/survival-simulator" component={SurvivalSimulatorPage} />
        <Route path="/survival/:simId" component={SurvivalSimulatorPage} />
        <Route path="/pricing" component={PricingPage} />
        <Route path="/features">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><MarketingFeaturesPage /></Suspense>}</Route>
        <Route path="/product">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><ProductPage /></Suspense>}</Route>
        <Route path="/about">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><AboutPage /></Suspense>}</Route>
        <Route path="/compare">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><ComparePage /></Suspense>}</Route>
        <Route path="/customers">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><CustomersPage /></Suspense>}</Route>
        <Route path="/use-cases">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><UseCasesPage /></Suspense>}</Route>
        <Route path="/how-it-works">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><HowItWorksPage /></Suspense>}</Route>
        <Route path="/alternatives">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><AlternativesPage /></Suspense>}</Route>
        <Route path="/signup">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><SignupPage /></Suspense>}</Route>
        <Route path="/security">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><SecurityPage /></Suspense>}</Route>
        <Route path="/contact">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><ContactPage /></Suspense>}</Route>
        <Route path="/blog/:slug">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><BlogPage /></Suspense>}</Route>
        <Route path="/blog">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><BlogPage /></Suspense>}</Route>
        <Route path="/faq">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><FAQPage /></Suspense>}</Route>
        <Route path="/ai-cfo">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><AiCfoPage /></Suspense>}</Route>
        <Route path="/tools">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><ToolsIndexPage /></Suspense>}</Route>
        <Route path="/tools/runway-calculator">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><RunwayCalculatorPage /></Suspense>}</Route>
        <Route path="/tools/dilution">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><DilutionPage /></Suspense>}</Route>

        <Route path="/tools/ltv-cac">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}><LtvCacPage /></Suspense>}</Route>
        <Route path="/tools/d2c-contribution-margin">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}><D2cContributionMarginPage /></Suspense>}</Route>
        <Route path="/vs/runway-calculator-vs-spreadsheet">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><VsRunwayCalculatorVsSpreadsheetPage /></Suspense>}</Route>
        <Route path="/default-alive">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><DefaultAlivePage /></Suspense>}</Route>
        <Route path="/tools/burn-multiple">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><BurnMultiplePage /></Suspense>}</Route>
        {/* Industry homepages, one per entry in client/src/data/industry-pages.ts. */}
        <Route path="/for/:slug">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><IndustryLandingPage /></Suspense>}</Route>
        <Route path="/runway/:slug">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><RunwayByIndustryPage /></Suspense>}</Route>
        <Route path="/embed/survival">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><EmbedSurvivalPage /></Suspense>}</Route>
        {/* HAG-449: the entry point the hero's "View Demo" uses. It opens a private
            demo workspace (own copy of the sample company) and drops the visitor straight into /overview in
            Demo Mode — no login form, no "Welcome back". /demo stays as the page
            that explains what the demo is. */}
        <Route path="/demo/enter">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><DemoRedirectPage /></Suspense>}</Route>
        <Route path="/demo">{() => <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}><DemoPage /></Suspense>}</Route>
        <Route path="/auth/callback" component={AuthCallback} />
        <Route path="/auth" component={AuthPage} />
        <Route path="/reset-password" component={ResetPasswordPage} />
        <Route path="/verify-email" component={VerifyEmailPage} />
        <Route path="/unsubscribe" component={UnsubscribePage} />
        <Route path="/privacy" component={PrivacyPolicyPage} />
        <Route path="/terms" component={TermsOfServicePage} />
        <Route path="/refund-policy" component={RefundPolicyPage} />
      {/* /login means login. /register and /join still land on the register
          form so old links do not drop people on the login form. /signup is a
          public get-started page that renders the same form from a prerendered
          document, so every register entry now points there (HAG-449). */}
      <Route path="/login">
        {() => <Redirect to="/auth" />}
      </Route>
      <Route path="/register">
        {() => <RedirectToSignupKeepingSearch />}
      </Route>
      <Route path="/join">
        {() => <RedirectToSignupKeepingSearch />}
      </Route>
      {/* cleya.ai leftover traffic (#44 defer). No matching/referral/apply
          product exists — send visitors to a live marketing page, not 404. */}
      <Route path="/apply">
        {() => <Redirect to="/signup" />}
      </Route>
      <Route path="/matches">
        {() => <Redirect to="/" />}
      </Route>
      <Route path="/referral">
        {() => <Redirect to="/signup" />}
      </Route>
      <Route path="/onboarding">
        {() => <AuthenticatedRoute component={OnboardingPage} allowWithoutCompany />}
      </Route>
      <Route path="/onboard">
        {() => <Redirect to="/onboarding" />}
      </Route>
      <Route path="/">
        {() => <PublicOrAuthHome />}
      </Route>
      <Route path="/overview">
        {() => <AuthenticatedRoute component={OverviewPage} />}
      </Route>
      <Route path="/dashboard">
        {() => <AuthenticatedRoute component={OverviewPage} />}
      </Route>
      <Route path="/kpi-board">
        {() => <AuthenticatedRoute component={KPIBoardPage} />}
      </Route>
      <Route path="/truth-scan">
          {() => <AuthenticatedRoute component={TruthScanPage} />}
        </Route>
        <Route path="/truth">
        {() => <AuthenticatedRoute component={TruthScanPage} />}
      </Route>
      <Route path="/health-check">
        {() => <AuthenticatedRoute component={TruthScanPage} />}
      </Route>
      <Route path="/data">
        {() => <AuthenticatedRoute component={DataInputPage} />}
      </Route>
      {/* Legacy alias kept for old bookmarks; live ingest is /data. */}
      <Route path="/ingest">
        {() => <Redirect to="/data" />}
      </Route>
      <Route path="/data/verify/:sessionId">
        {() => <AuthenticatedRoute component={DataVerificationPage} />}
      </Route>
      <Route path="/simulate">
        {() => <AuthenticatedRoute component={SimulateWorkspace} />}
      </Route>
      <Route path="/simulator">
        {() => <Redirect to="/simulate" />}
      </Route>
      <Route path="/simulation">
        {() => <Redirect to="/simulate" />}
      </Route>
      <Route path="/simulate-v2">
        {() => <AuthenticatedRoute component={SimulateV2Page} />}
      </Route>
      <Route path="/simulate-v2/shared/:token">
        {() => <SharedSimulationPage />}
      </Route>
      <Route path="/help">
        {() => <Redirect to="/docs" />}
      </Route>
      <Route path="/data-input">
        {() => <Redirect to="/data" />}
      </Route>
      <Route path="/scenarios">
        {() => <Redirect to="/simulate" />}
      </Route>
      <Route path="/scenarios/:id">
        {() => <AuthenticatedRoute component={ScenariosPage} />}
      </Route>
      {/* TruthScanGate previously sent founders here after finalize. No client
          route existed, so the SPA catch-all rendered the 404 page. */}
      <Route path="/companies/:companyId/scenarios">
        {() => <Redirect to="/simulate" />}
      </Route>
      <Route path="/decisions">
        {() => <AuthenticatedRoute component={DecisionsPage} />}
      </Route>
      <Route path="/copilot">
        {() => <AuthenticatedRoute component={CopilotPage} />}
      </Route>
      <Route path="/integrations">
        {() => <AuthenticatedRoute component={IntegrationsPage} />}
      </Route>
      <Route path="/marketplace">
        {() => <AuthenticatedRoute component={ConnectorMarketplacePage} />}
      </Route>
      {/* The add-data-source wizard faked "Test connection" and "connected"
          without calling the API. Integrations is the real connect flow. */}
      <Route path="/add-data-source">
        {() => <Redirect to="/integrations" />}
      </Route>
      {/* Marketplace "manage" and add-data-source complete navigated here.
          No connector-detail page exists — Integrations is the live dest. */}
      <Route path="/data-source/:id">
        {() => <Redirect to="/integrations" />}
      </Route>
      <Route path="/profit">
        {() => <AuthenticatedRoute component={ProfitPage} />}
      </Route>
      <Route path="/alerts">
        {() => <AuthenticatedRoute component={AlertsPage} />}
      </Route>
      <Route path="/templates">
        {() => <AuthenticatedRoute component={TemplatesPage} />}
      </Route>
      <Route path="/docs">
        {() => <AuthenticatedRoute component={DocsPage} />}
      </Route>
      <Route path="/admin/messaging">
        {() => <AdminRoute component={MessagingPage} />}
      </Route>
      <Route path="/cap-table">
        {() => <GatedRoute component={CapTablePage} feature="cap_table" />}
      </Route>
      <Route path="/fundraising">
        {() => <GatedRoute component={FundraisingPage} feature="fundraising_os" />}
      </Route>
      <Route path="/investor-room">
        {() => <GatedRoute component={InvestorRoomPage} feature="investor_room" />}
      </Route>
      <Route path="/dashboards">
        {() => <AuthenticatedRoute component={DashboardsPage} />}
      </Route>
      <Route path="/dashboard/:id">
        {() => <AuthenticatedRoute component={DashboardBuilderPage} />}
      </Route>
      <Route path="/metrics">
        {() => <AuthenticatedRoute component={MetricCatalogPage} />}
      </Route>
      <Route path="/suggested-metrics">
        {() => <AuthenticatedRoute component={SuggestedMetricsPage} />}
      </Route>
      <Route path="/journal">
        {() => <AuthenticatedRoute component={JournalPage} />}
      </Route>
      <Route path="/goals">
        {() => <AuthenticatedRoute component={GoalsPage} />}
      </Route>
      <Route path="/hiring-planner">
        {() => <GatedRoute component={HiringPlannerPage} feature="hiring_planner" />}
      </Route>
      <Route path="/doc-generator">
        {() => <GatedRoute component={DocGeneratorPage} feature="document_generator" />}
      </Route>
      <Route path="/ai-graphics">
        {() => <GatedRoute component={AIGraphicsPage} feature="ai_graphics" />}
      </Route>
      <Route path="/digital-twin">
        {() => <GatedRoute component={DigitalTwinPage} feature="digital_twin" />}
      </Route>
      <Route path="/competition">
        {() => <AuthenticatedRoute component={CompetitionPage} />}
      </Route>
      <Route path="/intelligence">
        {() => <AuthenticatedRoute component={IntelligenceGraphPage} />}
      </Route>
      <Route path="/settings/notifications">
        {() => <Redirect to="/settings" />}
      </Route>
      <Route path="/account/notifications">
        {() => <Redirect to="/settings" />}
      </Route>
      <Route path="/settings">
        {() => <AuthenticatedRoute component={SettingsPage} allowWithoutCompany />}
      </Route>
      <Route path="/profile">
        {() => <Redirect to="/settings" />}
      </Route>
      <Route path="/billing">
        {() => <AuthenticatedRoute component={BillingPage} allowWithoutCompany />}
      </Route>
      <Route path="/admin/login" component={AdminLoginPage} />
      <Route path="/admin">
        {() => <AdminRoute component={AdminDashboard} />}
      </Route>
      <Route path="/admin/users">
        {() => <AdminRoute component={AdminUsers} />}
      </Route>
      <Route path="/admin/companies">
        {() => <AdminRoute component={AdminCompanies} />}
      </Route>
      <Route path="/admin/billing">
        {() => <AdminRoute component={AdminBilling} />}
      </Route>
      <Route path="/admin/metrics">
        {() => <AdminRoute component={AdminMetrics} />}
      </Route>
      <Route path="/admin/login-history">
        {() => <AdminRoute component={AdminLoginHistory} />}
      </Route>
      <Route path="/admin/activity">
        {() => <AdminRoute component={AdminActivity} />}
      </Route>
      <Route path="/admin/invites">
        {() => <AdminRoute component={AdminInvites} />}
      </Route>
      <Route path="/admin/email-templates">
        {() => <AdminRoute component={AdminEmailTemplates} />}
      </Route>
      <Route path="/admin/email-tracking">
        {() => <AdminRoute component={AdminEmailTracking} />}
      </Route>
      <Route path="/admin/llm-audit">
        {() => <AdminRoute component={AdminLLMAudit} />}
      </Route>
      <Route path="/admin/evals">
        {() => <AdminRoute component={AdminEvals} />}
      </Route>
                <Route path="/admin/ai-governance">
                    {() => <AdminRoute component={AiGovernancePage} />}
                </Route>
      <Route path="/admin/team">
        {() => <AdminRoute component={AdminTeam} />}
      </Route>
      <Route path="/admin/system">
        {() => <AdminRoute component={AdminSystemTools} />}
      </Route>
      <Route path="/admin/growth">
        {() => <AdminRoute component={AdminGrowth} />}
      </Route>
      <Route path="/admin/lead-gen">
        {() => <AdminRoute component={LeadGenAdmin} />}
      </Route>
      <Route path="/admin/lead-gen/leads">
        {() => <AdminRoute component={LeadGenAdmin} />}
      </Route>
      <Route path="/admin/lead-gen/campaigns">
        {() => <AdminRoute component={LeadGenAdmin} />}
      </Route>
      <Route path="/admin/lead-gen/templates">
        {() => <AdminRoute component={LeadGenAdmin} />}
      </Route>
      <Route path="/admin/lead-gen/settings">
        {() => <AdminRoute component={LeadGenAdmin} />}
      </Route>
      <Route path="/admin/lead-gen/live">
        {() => <AdminRoute component={LeadGenAdmin} />}
      </Route>
      <Route path="/qa">
        {() => <AdminRoute component={QAFrontPage} />}
      </Route>
        <Route path="/scenarios/shared/:uuid" component={SharedScenarioPage} />
        <Route path="/owner-console" component={OwnerConsole} />
        <Route component={NotFound} />
      </Switch>
      </Suspense>
    </ErrorBoundary>
    </SessionRecordingSync>
  );
}

interface CopilotMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
  followups?: string[];
}

function CopilotDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { currentCompany } = useFounderStore();

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async (overrideMsg?: string) => {
    const q = (overrideMsg || input).trim();
    if (!q || isLoading || !currentCompany?.id) return;
    if (!overrideMsg) setInput('');
    setMessages(prev => [...prev, { role: 'user', content: q }]);
    setIsLoading(true);
    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await apiRequest('POST', `/api/companies/${currentCompany.id}/quick-chat`, {
        message: q,
        conversation_history: history,
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response || 'No response available.',
        sources: data.sources_used,
        followups: data.suggested_followups,
      }]);
      trackEvent('copilot_message', { company_id: currentCompany?.id, source: 'drawer' });
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I couldn\'t process that right now. Try again or visit the full Copilot page.' }]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, currentCompany?.id, messages]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setInput('');
  }, []);

  const lastAssistantMsg = messages.filter(m => m.role === 'assistant').slice(-1)[0];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[420px] sm:w-[480px] p-0 flex flex-col" data-testid="drawer-copilot">
        <SheetHeader className="p-4 pb-2 border-b shrink-0">
          <SheetTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Copilot
            {messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearChat} className="ml-auto text-xs text-muted-foreground h-6 px-2" data-testid="button-copilot-clear">
                Clear
              </Button>
            )}
            <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 bg-primary/15 text-primary border-0 ${messages.length === 0 ? 'ml-auto' : ''}`}>
              <Command className="h-2.5 w-2.5 mr-0.5" />K
            </Badge>
          </SheetTitle>
        </SheetHeader>
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {!currentCompany && messages.length === 0 && (
            <div className="text-center py-8 space-y-3">
              <AlertTriangle className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-sm text-muted-foreground">Select a company first to start chatting with the AI copilot.</p>
            </div>
          )}
          {currentCompany && messages.length === 0 && (
            <div className="text-center py-8 space-y-4">
              <Sparkles className="h-8 w-8 text-primary/40 mx-auto" />
              <div>
                <p className="text-sm font-medium">Ask anything about your finances</p>
                <p className="text-xs text-muted-foreground mt-1">I have access to all your company data and real-time market research</p>
              </div>
              <div className="flex flex-col gap-1.5">
                {[
                  'What was my payroll cost last month?',
                  'How has revenue trended over the last 3 months?',
                  'What\'s my current runway?',
                  'How does my burn rate compare to industry benchmarks?',
                  'What should my target gross margin be?',
                ].map(q => (
                  <Button key={q} variant="outline" size="sm" className="text-xs justify-start" onClick={() => sendMessage(q)} data-testid={`copilot-prompt-${q.slice(0, 20).replace(/\s/g, '-').toLowerCase()}`}>
                    {q}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] rounded-md px-3 py-2 text-sm ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`} data-testid={`copilot-msg-${i}`}>
                {msg.role === 'assistant' ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_li]:my-0.5 [&_strong]:text-foreground">
                    <Suspense fallback={<span>{msg.content}</span>}><ReactMarkdownLazy skipHtml disallowedElements={['script', 'iframe', 'object', 'embed']}>{msg.content}</ReactMarkdownLazy></Suspense>
                  </div>
                ) : msg.content}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2 pt-1.5 border-t border-border/50">
                    {msg.sources.map(s => (
                      <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary/70">{s}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-md px-3 py-2 text-sm flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing your data...
              </div>
            </div>
          )}
        </div>
        {!isLoading && lastAssistantMsg?.followups && lastAssistantMsg.followups.length > 0 && (
          <div className="px-4 pb-2 shrink-0">
            <div className="flex flex-wrap gap-1">
              {lastAssistantMsg.followups.map(f => (
                <Button key={f} variant="outline" size="sm" className="text-[11px] h-7" onClick={() => sendMessage(f)} data-testid={`copilot-followup-${f.slice(0, 15).replace(/\s/g, '-').toLowerCase()}`}>
                  {f}
                </Button>
              ))}
            </div>
          </div>
        )}
        <div className="border-t p-3 shrink-0">
          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
              placeholder="Ask about your financials..."
              aria-label="Ask the copilot a question"
              className="flex-1"
              data-testid="input-copilot-drawer"
            />
            <Button size="icon" onClick={() => sendMessage()} disabled={isLoading || !input.trim()} aria-label="Send message" data-testid="button-copilot-send">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Relative age for an alert timestamp.
 *
 * The server stores naive UTC ISO strings with no trailing Z. Parsed as-is the
 * browser reads them as local time, which is how the dashboard ended up showing
 * data as "in about 7 hours". Append the Z when it is missing.
 */
function formatAlertAge(timestamp: string): string {
  const iso = /[zZ]|[+-]\d{2}:?\d{2}$/.test(timestamp) ? timestamp : `${timestamp}Z`;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, currentCompany, truthScan, currentStep, currentScenario, latestRun } = useFounderStore();
  const [location, navigate] = useLocation();
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const { metrics: liveMetrics, isLoading: metricsLoading } = useFinancialMetrics();
  const confidence = truthScan?.data_confidence_score || 0;

  /**
   * Real alerts for the header bell.
   *
   * This used to be three hardcoded <DropdownMenuItem>s — "Runway below 12
   * months / 2 hours ago", "Monthly burn up from $18K to $20.7K", a "3 active"
   * badge and an unconditional red dot — none of it tied to any company. A
   * founder with zero alerts saw a clean sidebar and, inches away, a red dot
   * claiming three, with dollar figures belonging to nobody. The churn item even
   * fell back to the literal '3.2%', the same invented churn figure that was
   * removed from the truth scan.
   *
   * Same query key the sidebar already uses, so the two read from one source and
   * cannot disagree.
   */
  const { data: smartAlertsData } = useQuery<{ alerts: any[]; total: number; unacknowledged_count?: number }>({
    queryKey: ["/api/companies", currentCompany?.id, "smart-alerts"],
    enabled: !!currentCompany?.id,
  });

  const headerAlerts = (smartAlertsData?.alerts ?? []).filter((a: any) => !a.acknowledged);
  // The API returns unacknowledged_count; keep the client-side count as a
  // fallback so a shape change degrades to "no badge" rather than a wrong one.
  const unreadAlertCount = smartAlertsData?.unacknowledged_count ?? headerAlerts.length;

  useEffect(() => {
    initPostHog();
    initXAds();
  }, []);

  useEffect(() => {
    trackPageView(location);
  }, [location]);

  // Identify on sign-in; reset ONLY on an actual sign-out.
  //
  // This used to call resetUser() whenever `user` was falsy, which on every
  // marketing page is the very first render. posthog.reset() mints a new
  // distinct_id and a new session_id, so each anonymous visitor was silently
  // split into two identities and two sessions — and an ad click could never
  // be joined to a later signup. The ref remembers whether we were previously
  // identified, so a reset fires on the identified -> anonymous transition and
  // nowhere else.
  const wasIdentified = useRef(false);
  useEffect(() => {
    if (user) {
      identifyUser(user.id, user.email, user.role);
      wasIdentified.current = true;
    } else if (wasIdentified.current) {
      resetUser();
      wasIdentified.current = false;
    }
  }, [user]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        const tag = (e.target as HTMLElement)?.tagName;
        const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
        if (isEditable && !copilotOpen) return;
        e.preventDefault();
        setCopilotOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [copilotOpen]);
  
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };
  
  const marketingPaths = [
    '/', '/features', '/product', '/pricing', '/about', '/compare', '/customers', '/use-cases', '/how-it-works', '/alternatives', '/blog', '/faq',
    '/contact', '/demo', '/demo/enter', '/auth', '/onboarding', '/onboard', '/owner-console',
    '/survival-simulator', '/default-alive', '/privacy', '/terms', '/refund-policy', '/security',
    '/reset-password', '/verify-email', '/auth/callback',
    '/login', '/signup', '/register', '/join',
    '/ai-cfo', '/embed/survival', '/tools',
  ];
  const marketingPrefixes = [
    '/blog/', '/tools/', '/admin', '/scenarios/shared/',
    '/survival/', '/runway/', '/embed/', '/vs/', '/for/',
  ];
  // Use wouter's location (not window.location) so client-side navigations
  // re-evaluate the shell instead of keeping whatever was true on hard load.
  const currentPath = (location || (typeof window !== 'undefined' ? window.location.pathname : '/')).split('?')[0];
  const isStandalonePage =
    marketingPaths.includes(currentPath) ||
    marketingPrefixes.some((p) => currentPath.startsWith(p));
  
  if (!user || isStandalonePage) {
    return <>{children}</>;
  }
  
  const getConfidenceBadge = () => {
    if (!truthScan) return null;
    const badgeClass = "text-xs whitespace-nowrap shrink-0 cursor-pointer hidden sm:inline-flex";
    const handleClick = () => navigate('/data');
    if (confidence <= 0) {
      // Nothing entered yet: an invitation, not a red failing grade.
      return <Badge variant="outline" className={`text-muted-foreground ${badgeClass}`} onClick={handleClick} data-testid="badge-confidence">Add your numbers</Badge>;
    }
    if (confidence < 60) {
      return <Badge variant="destructive" className={badgeClass} onClick={handleClick} data-testid="badge-confidence">Confidence: {confidence}%</Badge>;
    } else if (confidence < 80) {
      return <Badge className={`bg-amber-500/20 text-amber-400 ${badgeClass}`} onClick={handleClick} data-testid="badge-confidence">Confidence: {confidence}%</Badge>;
    }
    return <Badge className={`bg-emerald-500/20 text-emerald-400 ${badgeClass}`} onClick={handleClick} data-testid="badge-confidence">Confidence: {confidence}%</Badge>;
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full relative">
        <DashboardBackground />
        <div className="no-print">
          <AppSidebar />
        </div>
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative z-[1]">
          <BackendStatusBanner />
          <TrialBanner />
          {isDemoEmail(user?.email) && (
            <div className="no-print flex items-center justify-center gap-2 bg-amber-500/15 border-b border-amber-500/30 px-3 py-1.5 text-xs font-medium text-amber-400" data-testid="banner-demo-mode">
              <FlaskConical className="h-3.5 w-3.5 shrink-0" />
              {/*
                This is the ONLY way out of the demo, so it has to actually
                work. It previously linked to bare /auth, which lands on the
                login tab — and because the demo session is still active,
                PublicOrAuthHome bounced the user straight back to /overview.
                A recorded visitor tried /auth and / in turn and was returned
                to /overview both times before giving up.

                Signing out first is what makes the escape real: it clears the
                demo session so /signup renders instead of redirecting.
              */}
              <span>
                Demo Mode — You are viewing simulated sample data.{" "}
                <button
                  type="button"
                  className="underline hover:text-amber-300"
                  data-testid="button-demo-exit-signup"
                  onClick={async () => {
                    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch {}
                    useFounderStore.getState().logout();
                    navigate('/signup');
                  }}
                >
                  Sign up free
                </button>{" "}
                to use your own.
              </span>
            </div>
          )}
          {currentCompany?.is_sample && !isDemoEmail(user?.email) && (
            <SampleDataBanner />
          )}
          <header className="no-print flex items-center justify-between gap-2 p-2 px-3 border-b border-white/[0.06] bg-background/60 backdrop-blur-xl sticky top-0 z-50">
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <SidebarTrigger data-testid="button-sidebar-toggle" className="shrink-0" />
              {currentCompany && <div className="hidden sm:block"><Stepper currentStep={currentStep} /></div>}
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="hidden lg:block min-w-0 overflow-hidden shrink">
                <ContextBar 
                  scenarioName={currentScenario?.name}
                  scenarioId={currentScenario?.id}
                  runId={latestRun?.id}
                  runTimestamp={latestRun?.timestamp}
                />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative shrink-0"
                    data-testid="button-header-alerts"
                    aria-label={unreadAlertCount > 0 ? `Alerts, ${unreadAlertCount} unread` : "Alerts, none unread"}
                  >
                    <Bell className="h-4 w-4" />
                    {/* Gated on the real count. It used to render unconditionally,
                        so every account permanently looked like it had alerts. */}
                    {unreadAlertCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500" data-testid="indicator-alert-dot" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel className="flex items-center justify-between gap-2 flex-wrap">
                    <span>Recent Alerts</span>
                    {unreadAlertCount > 0 && (
                      <Badge variant="destructive" className="text-[10px]" data-testid="badge-alert-count">
                        {unreadAlertCount} active
                      </Badge>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {headerAlerts.length === 0 ? (
                    <div className="px-3 py-6 text-center" data-testid="alerts-empty">
                      <p className="text-sm text-muted-foreground">No active alerts</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        We&apos;ll flag runway, burn and retention changes here as they happen.
                      </p>
                    </div>
                  ) : (
                    headerAlerts.slice(0, 4).map((alert: any) => (
                      <DropdownMenuItem
                        key={alert.id}
                        className="flex items-start gap-3 p-3 cursor-pointer"
                        onClick={() => navigate('/alerts')}
                        data-testid={`alert-item-${alert.type || 'generic'}`}
                      >
                        <AlertTriangle
                          className={`h-4 w-4 mt-0.5 shrink-0 ${alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'}`}
                          aria-hidden="true"
                        />
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium">{alert.title}</p>
                          {alert.message && (
                            <p className="text-xs text-muted-foreground">{alert.message}</p>
                          )}
                          {alert.timestamp && (
                            <p className="text-[10px] text-muted-foreground flex items-center gap-1 flex-wrap">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatAlertAge(alert.timestamp)}
                            </p>
                          )}
                        </div>
                      </DropdownMenuItem>
                    ))
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="justify-center text-sm text-primary cursor-pointer" onClick={() => navigate('/alerts')} data-testid="button-view-all-alerts">
                    View All Alerts
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setBriefingOpen(true)} data-testid="button-header-briefing">
                <Sun className="h-4 w-4 mr-1" />
                <span className="hidden sm:inline">Briefing</span>
              </Button>
              {getConfidenceBadge()}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="shrink-0 rounded-full" aria-label="Account menu" data-testid="button-user-avatar">
                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                      {user?.email?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="text-sm font-medium truncate">{user?.email || 'Account'}</p>
                    <p className="text-xs text-muted-foreground">{user?.role || 'Member'}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/settings')} data-testid="menu-item-settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer text-destructive focus:text-destructive"
                    onClick={async () => {
                      try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch {}
                      useFounderStore.getState().logout();
                      window.location.href = '/auth';
                    }}
                    data-testid="menu-item-logout"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <Dialog open={briefingOpen} onOpenChange={setBriefingOpen}>
            <DialogContent className="sm:max-w-lg" data-testid="modal-briefing">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap" data-testid="text-modal-briefing-title">
                  <Sun className="h-5 w-5 text-amber-400" />
                  Morning Briefing
                </DialogTitle>
                <DialogDescription data-testid="text-modal-briefing-date">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                {metricsLoading ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="space-y-2 p-3 rounded-md bg-muted/50">
                        <Skeleton className="h-3 w-12" />
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    ))}
                  </div>
                ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1 p-3 rounded-md bg-muted/50">
                    <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
                      <DollarSign className="h-3.5 w-3.5" />
                      MRR
                    </div>
                    <p className="text-lg font-semibold" data-testid="text-briefing-modal-mrr">{formatCurrencyAbbrev(liveMetrics.mrr)}</p>
                    <p className="text-xs text-emerald-500" data-testid="text-briefing-modal-mrr-growth">{liveMetrics.mrr > 0 ? '+8.2% growth' : 'No data yet'}</p>
                  </div>
                  <div className="space-y-1 p-3 rounded-md bg-muted/50">
                    <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
                      <Flame className="h-3.5 w-3.5" />
                      Burn Rate
                    </div>
                    <p className="text-lg font-semibold" data-testid="text-briefing-modal-burn">{formatCurrencyAbbrev(liveMetrics.netBurn)}/mo</p>
                    <p className={`text-xs ${liveMetrics.burnMultiple > 2 ? 'text-amber-500' : 'text-emerald-500'}`} data-testid="text-briefing-modal-burn-status">{liveMetrics.burnMultiple > 2 ? 'Slightly elevated' : 'Under control'}</p>
                  </div>
                  <div className="space-y-1 p-3 rounded-md bg-muted/50">
                    <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
                      <Timer className="h-3.5 w-3.5" />
                      Runway
                    </div>
                    <p className="text-lg font-semibold" data-testid="text-briefing-modal-runway">{liveMetrics.runwayDisplay}</p>
                    <p className="text-xs text-muted-foreground" data-testid="text-briefing-modal-runway-cash">{formatCurrencyAbbrev(liveMetrics.cashOnHand)} cash</p>
                  </div>
                  <div className="space-y-1 p-3 rounded-md bg-muted/50">
                    <div className="flex items-center gap-1.5 flex-wrap text-xs text-muted-foreground">
                      <BarChart3 className="h-3.5 w-3.5" />
                      LTV:CAC
                    </div>
                    <p className="text-lg font-semibold" data-testid="text-briefing-modal-ltvcac">{liveMetrics.ltvCacRatio > 0 ? `${liveMetrics.ltvCacRatio.toFixed(1)}x` : 'N/A'}</p>
                    <p className={`text-xs ${liveMetrics.ltvCacRatio >= 3 ? 'text-emerald-500' : liveMetrics.ltvCacRatio >= 2 ? 'text-amber-500' : 'text-red-500'}`} data-testid="text-briefing-modal-ltvcac-status">{liveMetrics.ltvCacRatio >= 3 ? 'Healthy' : liveMetrics.ltvCacRatio >= 2 ? 'Fair' : 'Needs attention'}</p>
                  </div>
                </div>
                )}
                <Separator />
                {metricsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium flex items-center gap-1.5 flex-wrap">
                    <Sparkles className="h-4 w-4 text-primary" />
                    AI Insight
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-briefing-modal-insight">
                    {liveMetrics.burnMultiple > 1.5 ? `Burn multiple is ${liveMetrics.burnMultiple > 0 ? `at ${liveMetrics.burnMultiple.toFixed(1)}x` : 'elevated'}. Consider simulating "What if we cut hiring by 30%?" to see the runway impact.` : `Your burn efficiency looks solid.`}
                    {liveMetrics.churnRatePct > 2 ? ` Your churn is above target at ${liveMetrics.churnRatePct.toFixed(1)}% \u2014 addressing this could add 4+ months of runway.` : liveMetrics.churnRatePct > 0 ? ` Churn at ${liveMetrics.churnRatePct.toFixed(1)}% is within healthy range.` : ''}
                  </p>
                </div>
                )}
                <Separator />
                <div className="flex items-center gap-2 flex-wrap">
                  <Button size="sm" onClick={() => { setBriefingOpen(false); navigate('/simulate'); }} data-testid="button-briefing-modal-simulate">
                    Run Simulation
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setBriefingOpen(false); navigate('/overview'); }} data-testid="button-briefing-modal-overview">
                    Go to Overview
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <CopilotDrawer open={copilotOpen} onOpenChange={setCopilotOpen} />
          <Breadcrumbs />
          {/* Bottom padding so the floating Ask AI button never sits on top of the
              last form field or button on a page; content can scroll past it. */}
          <main className={`flex-1 overflow-auto bg-background ${location.startsWith("/copilot") ? "" : "pb-24"}`}>
            <AnimatedRouteWrapper>
              {children}
            </AnimatedRouteWrapper>
          </main>

          <AskAIButton />
          <CookieConsent />
        </div>
      </div>
    </SidebarProvider>
  );
}

function AnimatedRouteWrapper({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  // CSS enter animation (fc-route-enter), not framer-motion. A static import
  // of AnimatePresence here is what put the whole library into the entry
  // bundle that signup / onboarding / first insight all wait on.
  return (
    <div key={location} className="fc-route-enter">
      {children}
    </div>
  );
}

// The document URL, once, before route effects can replace it. First touch
// only: a later URL in this tab does not overwrite sessionStorage.
if (typeof window !== "undefined") {
  captureFirstTouchAttribution();
}

function App() {
  return (
    <ErrorBoundary
      onError={(error) => {
        // Global error logging - this could send to an error tracking service
        console.error('App-level Error:', error);
      }}
    >
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="dark" storageKey="founderconsole-theme">
          <TooltipProvider delayDuration={0}>
            <GlobalLoadingBar />
            <AppLayout>
              <Router />
            </AppLayout>
            <Toaster />
            <PlanLimitDialog />
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
