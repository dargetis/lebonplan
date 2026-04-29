'use client';

import Link from 'next/link';
import type { KycStatus } from '@/models';
import { KYC_STATUS_LABELS, kycStatusBadgeClass } from '@/utils/kyc-labels';

type KycRequiredStateProps = {
  title: string;
  description: string;
  kycStatus?: KycStatus;
  kycHref: string;
};

export function KycRequiredState({ title, description, kycStatus, kycHref }: KycRequiredStateProps) {
  return (
    <div className="rounded-2xl border border-warning/30 bg-warning/10 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-base-content">{title}</h1>
          <p className="mt-2 text-sm text-base-content/70">{description}</p>
          {kycStatus ? (
            <span className={`badge ${kycStatusBadgeClass(kycStatus)} mt-3`}>
              {KYC_STATUS_LABELS[kycStatus]}
            </span>
          ) : null}
        </div>
        <Link href={kycHref} className="btn btn-warning">
          Ouvrir le KYC
        </Link>
      </div>
    </div>
  );
}

type ActorEmptyStateProps = {
  title: string;
  description: string;
  ctaHref: string;
  ctaLabel: string;
};

export function ActorEmptyState({ title, description, ctaHref, ctaLabel }: ActorEmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-8 text-center">
      <h1 className="text-xl font-semibold text-base-content">{title}</h1>
      <p className="mx-auto mt-2 max-w-xl text-sm text-base-content/70">{description}</p>
      <Link href={ctaHref} className="btn btn-primary mt-5">
        {ctaLabel}
      </Link>
    </div>
  );
}
