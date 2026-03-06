"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { translations } from '@/utils/i18n';
import { OverviewSettings } from '@/components/settings/OverviewSettings';
import { PaymentsSettings } from '@/components/settings/PaymentsSettings';
import { LogisticsSettings } from '@/components/settings/LogisticsSettings';
import { Settings, CreditCard, Truck } from 'lucide-react';

type TabType = 'overview' | 'payments' | 'logistics';

const SettingsPage = () => {
  const { locale = 'fr' } = useParams();
  const t = translations[locale as 'fr' | 'en'];
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const renderTabContent = () => {
    switch (activeTab) {
      case 'payments':
        return <PaymentsSettings />;
      case 'logistics':
        return <LogisticsSettings />;
      case 'overview':
      default:
        return <OverviewSettings onTabChange={setActiveTab} />;
    }
  };

  return (
    <MainLayout translations={t} contentClassName="p-0" contentWrapperClassName="mx-3">
      <div className="w-full p-0">
        <section className="rounded-3xl border border-base-300 bg-base-100 shadow-sm">
          <div className="border-b border-base-300 p-6">
            <div className="mb-6 flex items-center gap-3">
              <Settings size={28} />
              <h1 className="text-3xl font-bold">Configuration Système</h1>
            </div>

            {/* Navigation par onglets */}
            <div className="tabs tabs-boxed bg-base-200 p-1">
              <button
                className={`tab ${activeTab === 'overview' ? 'tab-active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <Settings size={18} className="mr-2" />
                Vue d'ensemble
              </button>
              <button
                className={`tab ${activeTab === 'payments' ? 'tab-active' : ''}`}
                onClick={() => setActiveTab('payments')}
              >
                <CreditCard size={18} className="mr-2" />
                Paiements
              </button>
              <button
                className={`tab ${activeTab === 'logistics' ? 'tab-active' : ''}`}
                onClick={() => setActiveTab('logistics')}
              >
                <Truck size={18} className="mr-2" />
                Logistiques
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* Contenu de l'onglet actif */}
            {renderTabContent()}
          </div>
        </section>
      </div>
    </MainLayout>
  );
};

export default SettingsPage;
