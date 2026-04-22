'use client';

import { NotificationProvider } from '@/contexts/NotificationContext';
import { Toaster as CustomToaster } from './ui/toaster';
import { OrganizationProvider } from '@/app/context/OrganizationContext';
import { UserProvider } from '@/app/context/UserContext';
import { UserStatusProvider } from '@/contexts/UserStatusContext';

interface AppWrapperProps {
  children: React.ReactNode;
}

export function AppWrapper({ children }: AppWrapperProps) {
  return (
    <UserProvider>
    <OrganizationProvider>
    <UserStatusProvider>
    <NotificationProvider>
      {children}
      <CustomToaster />
    </NotificationProvider>
    </UserStatusProvider>
    </OrganizationProvider>
    </UserProvider>
  );
}
