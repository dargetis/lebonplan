import React from 'react';
import { ProfileTabsLayout } from '@/components/profile/profile-tabs-layout';

export default function ProfileLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <ProfileTabsLayout>{children}</ProfileTabsLayout>;
}
