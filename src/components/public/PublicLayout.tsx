import { ReactNode } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PublicTabs } from '@/components/shell/PublicTabs';

export function PublicLayout({ children, footerCta }: { children: ReactNode; footerCta?: boolean }) {
  return (
    <div className="min-h-screen bg-[hsl(222,47%,5%)] flex flex-col">
      <Header />
      <main className="flex-1 pt-[calc(3.5rem+env(safe-area-inset-top))] lg:pt-24">{children}</main>
      <Footer cta={footerCta} />
      <PublicTabs />
    </div>
  );
}
