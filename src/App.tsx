import React, { Suspense, lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import Index from "./pages/Index";
import AuthLinkRedirect from "@/components/auth/AuthLinkRedirect";

const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const StudentPortal = lazy(() => import("./pages/StudentPortal"));
const CourseViewer = lazy(() => import("./pages/CourseViewer"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const InstructorPanel = lazy(() => import("./pages/InstructorPanel"));
const AdFlowDashboard = lazy(() => import("./pages/AdFlowDashboard"));
const TeacherApplicationPage = lazy(() => import("./pages/TeacherApplicationPage"));
const MyStudioPage = lazy(() => import("./pages/MyStudioPage"));
const StudioCoursePage = lazy(() => import("./pages/StudioCoursePage"));
const StudioPanel = lazy(() => import("./pages/StudioPanel"));
const StudioInvitePage = lazy(() => import("./pages/public/StudioInvitePage"));
const StudioPlansPage = lazy(() => import("./pages/public/StudioPlansPage"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AuthProvider = lazy(() => import("@/contexts/AuthContext").then(m => ({ default: m.AuthProvider })));
const DataProvider = lazy(() => import("@/components/app/DataProvider"));
const RequireMembership = lazy(() => import("@/components/auth/RequireMembership"));

// Public pages
const CoursesPage = lazy(() => import("./pages/public/CoursesPage"));
const CourseDetailPage = lazy(() => import("./pages/public/CourseDetailPage"));
const LiveClassesPublicPage = lazy(() => import("./pages/public/LiveClassesPublicPage"));
const PricingPage = lazy(() => import("./pages/public/PricingPage"));
const TeachersPage = lazy(() => import("./pages/public/TeachersPage"));
const ContactPage = lazy(() => import("./pages/public/ContactPage"));
const SupportPage = lazy(() => import("./pages/public/SupportPage"));
const FreeMaterialPage = lazy(() => import("./pages/public/FreeMaterialPage"));
const LeadCapturePage = lazy(() => import("./pages/public/LeadCapturePage"));
const StudioLandingPage = lazy(() => import("./pages/public/StudioLandingPage"));
const HomeworkPage = lazy(() => import("./pages/HomeworkPage"));
const CertificatePage = lazy(() => import("./pages/public/CertificatePage"));
const SharedChartPage = lazy(() => import("./pages/public/SharedChartPage"));
const UnsubscribePage = lazy(() => import("./pages/public/UnsubscribePage"));
// (StaticPages se carga vía helper S abajo)

const PageFallback = () => (
  <div className="min-h-screen bg-[hsl(222,47%,5%)]" />
);

const WithAuth = ({ children }: { children: ReactNode }) => (
  <DataProvider>
    <AuthProvider>{children}</AuthProvider>
  </DataProvider>
);

const WithData = ({ children }: { children: ReactNode }) => (
  <DataProvider>{children}</DataProvider>
);

// Wrapper para exportaciones nombradas del módulo StaticPages
const S = (name: 'AboutPage'|'FaqPage'|'TermsPage'|'PrivacyPage'|'CancelPolicyPage'|'LoginAlias'|'RegisterAlias'|'RecoverAlias'|'TeacherAlias') => {
  const Cmp = lazy(async () => {
    const mod = await import("./pages/public/StaticPages");
    return { default: (mod as Record<string, React.ComponentType>)[name] };
  });
  return <Cmp />;
};

/** Cada pantalla nueva empieza arriba; al volver atrás se respeta dónde estabas. */
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (type !== "POP" && !hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, type]);
  return null;
};

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <AuthLinkRedirect>
      <Suspense fallback={<PageFallback />}>
        <Routes>
        <Route path="/" element={<Index />} />

        {/* Rutas públicas nuevas */}
        <Route path="/cursos" element={<CoursesPage />} />
        <Route path="/cursos/:slug" element={<CourseDetailPage />} />
        <Route path="/clases-en-vivo" element={<LiveClassesPublicPage />} />
        <Route path="/precios" element={<PricingPage />} />
        <Route path="/maestros" element={<TeachersPage />} />
        <Route path="/maestros/planes" element={<StudioPlansPage />} />
        <Route path="/para-maestros" element={<StudioPlansPage />} />
        <Route path="/software-para-maestros" element={<StudioPlansPage />} />
        <Route path="/contacto" element={<ContactPage />} />
        <Route path="/soporte" element={<WithAuth><SupportPage /></WithAuth>} />
        <Route path="/nosotros" element={S('AboutPage')} />
        <Route path="/preguntas-frecuentes" element={S('FaqPage')} />
        <Route path="/terminos" element={S('TermsPage')} />
        <Route path="/privacidad" element={S('PrivacyPage')} />
        <Route path="/politica-de-cancelacion" element={S('CancelPolicyPage')} />
        <Route path="/clases/:code" element={<WithData><LeadCapturePage /></WithData>} />
        <Route path="/baja" element={<WithData><UnsubscribePage /></WithData>} />
        <Route path="/chart/:code" element={<WithAuth><SharedChartPage /></WithAuth>} />
        <Route path="/certificado/:code" element={<WithData><CertificatePage /></WithData>} />
        <Route path="/material-gratis" element={<WithData><FreeMaterialPage /></WithData>} />
        <Route path="/material-gratis/:slug" element={<WithData><FreeMaterialPage /></WithData>} />

        {/* Alias */}
        <Route path="/login" element={S('LoginAlias')} />
        <Route path="/registro" element={S('RegisterAlias')} />
        <Route path="/recuperar-password" element={S('RecoverAlias')} />
        <Route path="/ser-maestro" element={S('TeacherAlias')} />

        {/* Alias de acceso/registro con email (evitan 404) */}
        <Route path="/auth/callback" element={<WithAuth><AuthCallback /></WithAuth>} />
        {["/signin","/sign-in","/log-in","/acceso","/entrar","/ingresar","/iniciar-sesion","/sesion","/auth/login","/auth/sign-in"].map((p) => (
          <Route key={p} path={p} element={S('LoginAlias')} />
        ))}
        {["/signup","/sign-up","/register","/registrarse","/crear-cuenta","/registro-email","/auth/signup","/auth/register","/auth/sign-up"].map((p) => (
          <Route key={p} path={p} element={S('RegisterAlias')} />
        ))}
        <Route path="/forgot-password" element={S('RecoverAlias')} />
        <Route path="/recuperar" element={S('RecoverAlias')} />
        <Route path="/auth/*" element={<WithAuth><Auth /></WithAuth>} />


        {/* Rutas privadas existentes */}
        <Route path="/empezar" element={<WithAuth><Onboarding /></WithAuth>} />
        <Route path="/auth" element={<WithAuth><Auth /></WithAuth>} />
        <Route path="/reset-password" element={<WithAuth><ResetPassword /></WithAuth>} />
        <Route path="/portal" element={<WithAuth><RequireMembership><StudentPortal /></RequireMembership></WithAuth>} />
        <Route path="/portal/curso/:courseId" element={<WithAuth><RequireMembership><CourseViewer /></RequireMembership></WithAuth>} />
        <Route path="/portal/curso/:courseId/leccion/:lessonId" element={<WithAuth><RequireMembership><CourseViewer /></RequireMembership></WithAuth>} />
        <Route path="/portal/*" element={<WithAuth><RequireMembership><StudentPortal /></RequireMembership></WithAuth>} />
        <Route path="/admin" element={<WithAuth><AdminPanel /></WithAuth>} />
        <Route path="/admin/*" element={<WithAuth><AdminPanel /></WithAuth>} />
        <Route path="/instructor" element={<WithAuth><InstructorPanel /></WithAuth>} />
        <Route path="/instructor/*" element={<WithAuth><InstructorPanel /></WithAuth>} />
        <Route path="/estudio" element={<WithAuth><StudioPanel /></WithAuth>} />
        <Route path="/estudio/*" element={<WithAuth><StudioPanel /></WithAuth>} />
        <Route path="/mi-estudio/curso/:id" element={<WithAuth><StudioCoursePage /></WithAuth>} />
        <Route path="/mi-estudio/tarea/:id" element={<WithAuth><HomeworkPage /></WithAuth>} />
        <Route path="/mi-estudio" element={<WithAuth><MyStudioPage /></WithAuth>} />
        <Route path="/invitacion/:code" element={<WithAuth><StudioInvitePage /></WithAuth>} />
        <Route path="/adflow" element={<WithAuth><AdFlowDashboard /></WithAuth>} />
        <Route path="/aplicar-maestro" element={<WithData><TeacherApplicationPage /></WithData>} />

        {/* Enlace personalizado del maestro: /mi-academia y /mi-academia/unirme */}
        <Route path="/:slug/unirme" element={<WithAuth><StudioInvitePage /></WithAuth>} />
        <Route path="/:slug" element={<WithData><StudioLandingPage /></WithData>} />

        <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AuthLinkRedirect>
  </BrowserRouter>
);

export default App;

