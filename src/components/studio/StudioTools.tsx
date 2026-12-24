import { Link } from 'react-router-dom';
import { FileMusic, ListMusic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PracticeCoachModal } from '@/components/student/PracticeCoachModal';
import { EarTrainerModal } from '@/components/student/EarTrainerModal';
import { MetronomeTunerModal } from '@/components/student/MetronomeTunerModal';
import { ChordCreatorModal } from '@/components/student/ChordCreatorModal';
import { MusicTheoryAssistant } from '@/components/student/MusicTheoryAssistant';
import { ChordGeneratorModal } from '@/components/student/ChordGeneratorModal';
import { ChordPhotoDetector } from '@/components/student/ChordPhotoDetector';
import { SongAnalyzerModal } from '@/components/student/SongAnalyzerModal';
import { AIToolGate } from '@/components/student/AIToolGate';
import { AI_TOOL_INSTRUMENTS } from '@/lib/instrument-access';
import type { TeacherAccount } from '@/hooks/useTeacherStudio';
import type { InstrumentSlug } from '@/lib/instrument-access';
import { isValidInstrument } from '@/lib/instrument-access';

export const StudioTools = ({ account }: { account: TeacherAccount }) => {
  const instrument: InstrumentSlug = isValidInstrument(account.primary_instrument)
    ? account.primary_instrument
    : 'guitar';

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Herramientas de Acorde Live</h2>
        <p className="text-xs text-muted-foreground">
          Úsalas en tus clases y pídeselas a tus alumnos como tarea.
        </p>
      </div>

      <Card className="p-4 bg-card/70 border-white/10">
        <div className="flex flex-wrap gap-2">
          <PracticeCoachModal />
          <EarTrainerModal />
          <MetronomeTunerModal />
          <ChordCreatorModal userInstrument={instrument} />
          <AIToolGate toolKey="theory_assistant" toolName="Asistente de teoría musical" buttonLabel="Teoría">
            <MusicTheoryAssistant userPlan="premium" />
          </AIToolGate>
          <AIToolGate
            toolKey="chord_generator"
            toolName="Generador de acordes"
            allowedInstruments={AI_TOOL_INSTRUMENTS.chord_generator}
            buttonLabel="Acordes"
          >
            <ChordGeneratorModal userPlan="premium" />
          </AIToolGate>
          <AIToolGate
            toolKey="chord_photo"
            toolName="Detector de acordes por foto"
            allowedInstruments={AI_TOOL_INSTRUMENTS.chord_photo}
            buttonLabel="Foto acordes"
          >
            <ChordPhotoDetector userPlan="premium" />
          </AIToolGate>
          <AIToolGate toolKey="song_analyzer" toolName="Analizador de canciones IA" buttonLabel="Canciones">
            <SongAnalyzerModal userPlan="premium" />
          </AIToolGate>
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/portal/charts">
              <ListMusic className="w-4 h-4" />
              Charts con IA
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/portal/partituras">
              <FileMusic className="w-4 h-4" />
              Creador de Partituras
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
};
