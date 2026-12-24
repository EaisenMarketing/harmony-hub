import { BookOpen, Clock, Award, Flame } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface DashboardStatsProps {
  completedLessons: number;
  totalHours: number;
  certificates: number;
  streak: number;
}

export const DashboardStats = ({ completedLessons, totalHours, certificates, streak }: DashboardStatsProps) => {
  const stats = [
    {
      label: 'Lecciones',
      value: completedLessons,
      icon: BookOpen,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Horas',
      value: totalHours,
      icon: Clock,
      color: 'text-secondary',
      bgColor: 'bg-secondary/10',
    },
    {
      label: 'Certificados',
      value: certificates,
      icon: Award,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
    },
    {
      label: 'Días seguidos',
      value: streak,
      icon: Flame,
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 md:grid-cols-2 md:gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="border-border/50 hover:shadow-md transition-shadow">
          <CardContent className="p-3 text-center md:text-left md:p-4 md:flex md:items-center md:gap-4">
            <div className={`hidden md:block p-3 rounded-xl ${stat.bgColor}`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-[11px] leading-tight md:text-sm text-muted-foreground">{stat.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
