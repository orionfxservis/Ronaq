import { RefObject, useEffect, useState } from 'react';
import { ArrowUp, Headphones } from 'lucide-react';

interface FloatingActionsProps {
  onOpenSupport?: () => void;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
  offsetBottomForNav?: boolean;
}

export function FloatingActions({
  onOpenSupport,
  scrollContainerRef,
  offsetBottomForNav = false,
}: FloatingActionsProps) {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const checkScroll = () => {
      const containerY = scrollContainerRef?.current?.scrollTop ?? 0;
      const winY = window.scrollY || document.documentElement.scrollTop || 0;
      setShowTop(Math.max(containerY, winY) > 120);
    };

    checkScroll();
    window.addEventListener('scroll', checkScroll, { passive: true });
    const node = scrollContainerRef?.current;
    if (node) {
      node.addEventListener('scroll', checkScroll, { passive: true });
    }
    return () => {
      window.removeEventListener('scroll', checkScroll);
      if (node) {
        node.removeEventListener('scroll', checkScroll);
      }
    };
  }, [scrollContainerRef]);

  const handleScrollTop = () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';
    if (scrollContainerRef?.current && scrollContainerRef.current.scrollTop > 0) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior });
    }
    window.scrollTo({ top: 0, behavior });
  };

  return (
    <div
      className={`fixed right-4 lg:right-6 z-40 flex flex-row items-center gap-2.5 pointer-events-none ${
        offsetBottomForNav ? 'bottom-20' : 'bottom-5 lg:bottom-6'
      }`}
    >
      <button
        type="button"
        onClick={handleScrollTop}
        aria-label="Go to top"
        title="Go to top"
        aria-hidden={!showTop}
        tabIndex={showTop ? 0 : -1}
        className={`w-11 h-11 rounded-full bg-[#14243A] text-[#D5B477] border border-[#D5B477]/50 shadow-[0_8px_24px_rgba(13,25,43,0.28)] hover:bg-[#1E3454] hover:-translate-y-0.5 active:scale-95 transition-all duration-300 ease-out flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477] ${
          showTop
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-2 scale-90 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-5 h-5" />
      </button>

      {onOpenSupport && (
        <button
          type="button"
          onClick={onOpenSupport}
          aria-label="Online Support"
          className="pointer-events-auto h-11 px-4 rounded-full bg-[#D5B477] text-[#14243A] border border-[#A67C37]/60 shadow-[0_8px_24px_rgba(13,25,43,0.25)] hover:bg-[#C4A05D] hover:-translate-y-0.5 active:scale-95 transition-all duration-150 inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14243A]"
        >
          <Headphones className="w-4 h-4 shrink-0" />
          <span>Online Support</span>
        </button>
      )}
    </div>
  );
}
