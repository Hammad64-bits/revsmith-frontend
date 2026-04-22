'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export function DashboardLoadingBar() {
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Show loading bar when navigation starts
    setIsLoading(true);

    // Hide loading bar after a short delay
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [pathname]);

  if (!isLoading) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <div className="h-1 bg-primary animate-progress origin-left" />
    </div>
  );
}