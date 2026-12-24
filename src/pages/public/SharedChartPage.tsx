import { Link, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import logo from '@/assets/logo.webp';
import { Button } from '@/components/ui/button';
import { ChartWorkspace } from '@/components/chart/ChartWorkspace';
import { useSharedChart } from '@/hooks/useCharts';
import { Seo } from '@/lib/seo';

const SharedChartPage = () => {
  const { code } = useParams();
  const { data, isLoading, isError, refetch } = useSharedChart(code);

  return (
    <div className="min-h-screen bg-background">
      <Seo title={data ? `${data.doc.title} – Chart` : 'Chart'} description="Chart con acordes, secciones y cambio de tono." path={`/chart/${code}`} noindex />
      <header className="border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-foreground">
            <img src={logo} alt="" className="w-8 h-8 rounded-lg object-cover" /> Acorde Live
          </Link>
          <Button asChild size="sm"><Link to="/registro">Aprende a tocarla</Link></Button>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 md:p-8">
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mt-24" /> : data ? (
          <ChartWorkspace initial={data.doc} version={data.doc.words.length ? 'vocal' : 'chart'} readOnly />
        ) : (
          <div className="text-center py-24 space-y-3">
            <h1 className="text-xl font-semibold text-foreground">{isError ? 'No pudimos abrir el chart' : 'Este chart ya no está disponible'}</h1>
            {isError
              ? <Button variant="outline" onClick={() => refetch()}>Reintentar</Button>
              : <p className="text-muted-foreground">Puede que su autor haya dejado de compartirlo. Pídele un enlace nuevo.</p>}
          </div>
        )}
      </main>
    </div>
  );
};

export default SharedChartPage;
