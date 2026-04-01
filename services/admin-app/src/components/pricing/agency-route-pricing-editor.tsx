'use client';

import React from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { AgencyRoutePricingRules, Category } from '@/models';
import { createTierId } from './pricing-editor-utils';
import { RouteTabFormGroup } from './route-tab-form-group';

type Props = {
  rules: AgencyRoutePricingRules;
  categories: Category[];
  canEdit: boolean;
  canManageRouteTabs?: boolean;
  onChange: (rules: AgencyRoutePricingRules) => void;
  onValidationChange?: (errors: string[]) => void;
};

const EMPTY_ROUTE: AgencyRoutePricingRules['routes'][number] = {
  routeKey: '',
  tiers: [],
};

type RouteTabModel = {
  id: string;
  value: AgencyRoutePricingRules['routes'][number];
};

const ensureRoutes = (routes: AgencyRoutePricingRules['routes']): AgencyRoutePricingRules['routes'] =>
  routes.length > 0 ? routes : [EMPTY_ROUTE];

const buildRouteTabs = (
  routes: AgencyRoutePricingRules['routes'],
  previousTabs: RouteTabModel[] = [],
): RouteTabModel[] =>
  ensureRoutes(routes).map((route, index) => ({
    id: previousTabs[index]?.id ?? createRouteTabId(),
    value: route,
  }));

const buildRoutesSignature = (routes: AgencyRoutePricingRules['routes']): string =>
  JSON.stringify(
    ensureRoutes(routes).map((route) => ({
      routeKey: route.routeKey,
      tiers: route.tiers,
    })),
  );

const createRouteTabId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `route-tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const formatRouteLabel = (routeKey: string, index: number): string => {
  if (!routeKey.trim()) {
    return `Route ${index + 1}`;
  }

  const [left = '', right = ''] = routeKey.split('|');
  const labelFromSegment = (segment: string) => {
    const [, city = segment] = segment.split(':', 2);
    return city
      .split(/[^a-z0-9]+/i)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  };

  return `${labelFromSegment(left)} <-> ${labelFromSegment(right)}`;
};

export const AgencyRoutePricingEditor: React.FC<Props> = ({
  rules,
  categories,
  canEdit,
  canManageRouteTabs = canEdit,
  onChange,
  onValidationChange,
}) => {
  const initialTabs = React.useMemo(() => buildRouteTabs(rules.routes), [rules.routes]);
  const [routeTabs, setRouteTabs] = React.useState<RouteTabModel[]>(initialTabs);
  const [activeTabId, setActiveTabId] = React.useState<string>(() => initialTabs[0]?.id ?? createRouteTabId());
  const localRoutesSignature = React.useMemo(
    () => buildRoutesSignature(routeTabs.map((tab) => tab.value)),
    [routeTabs],
  );
  const externalRoutesSignature = React.useMemo(() => buildRoutesSignature(rules.routes), [rules.routes]);

  React.useEffect(() => {
    if (externalRoutesSignature === localRoutesSignature) {
      return;
    }

    const nextTabs = buildRouteTabs(rules.routes, routeTabs);
    setRouteTabs(nextTabs);
    if (!nextTabs.some((tab) => tab.id === activeTabId)) {
      setActiveTabId(nextTabs[0]?.id ?? createRouteTabId());
    }
  }, [activeTabId, externalRoutesSignature, localRoutesSignature, routeTabs, rules.routes]);

  const activeRouteIndex = routeTabs.findIndex((tab) => tab.id === activeTabId);
  const safeActiveRouteIndex = activeRouteIndex >= 0 ? activeRouteIndex : 0;
  const activeRouteTab = routeTabs[safeActiveRouteIndex] ?? {
    id: createRouteTabId(),
    value: EMPTY_ROUTE,
  };
  const activeRoute = activeRouteTab.value;

  const commitTabs = (nextTabs: RouteTabModel[]) => {
    const safeTabs = nextTabs.length > 0 ? nextTabs : [{ id: createRouteTabId(), value: EMPTY_ROUTE }];
    setRouteTabs(safeTabs);
    onChange({
      ...rules,
      routes: safeTabs.map((tab) => tab.value),
    });
  };

  const addRoute = () => {
    const nextTab = {
      id: createRouteTabId(),
      value: { ...EMPTY_ROUTE },
    };
    commitTabs([...routeTabs, nextTab]);
    setActiveTabId(nextTab.id);
  };

  const duplicateActiveRoute = () => {
    const duplicatedTab: RouteTabModel = {
      id: createRouteTabId(),
      value: {
        ...activeRoute,
        tiers: activeRoute.tiers.map((tier) => ({
          default: { ...tier.default, id: createTierId() },
          byCategory: tier.byCategory.map((entry) => ({ ...entry })),
        })),
      },
    };
    commitTabs([
      ...routeTabs,
      duplicatedTab,
    ]);
    setActiveTabId(duplicatedTab.id);
  };

  const deleteActiveRoute = () => {
    if (routeTabs.length <= 1) {
      return;
    }

    const nextTabs = routeTabs.filter((tab) => tab.id !== activeRouteTab.id);
    commitTabs(nextTabs);
    setActiveTabId(nextTabs[Math.max(0, safeActiveRouteIndex - 1)]?.id ?? nextTabs[0].id);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-base-300 bg-base-200/40 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-base-content">Routes de l’agence</p>
            <p className="text-xs text-base-content/60">
              Une seule famille pricing par agence, avec un onglet par itinéraire configuré.
            </p>
          </div>

          {canManageRouteTabs ? (
            <div className="flex items-center gap-2">
              <button className="btn btn-outline btn-sm" type="button" onClick={addRoute}>
                <Plus size={16} />
                Ajouter une route
              </button>
              <button className="btn btn-outline btn-sm" type="button" onClick={duplicateActiveRoute}>
                <Copy size={16} />
                Dupliquer la route
              </button>
              <button
                className="btn btn-outline btn-sm"
                type="button"
                onClick={deleteActiveRoute}
                disabled={routeTabs.length <= 1}
              >
                <Trash2 size={16} />
                Supprimer la route
              </button>
            </div>
          ) : null}
        </div>

        <div role="tablist" className="tabs tabs-border" aria-label="Routes de l'agence">
          {routeTabs.map((tab, index) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              className={`tab ${activeTabId === tab.id ? 'tab-active' : ''}`}
              aria-selected={activeTabId === tab.id}
              onClick={() => setActiveTabId(tab.id)}
            >
              {formatRouteLabel(tab.value.routeKey, index)}
            </button>
          ))}
        </div>
      </div>

      <RouteTabFormGroup
        key={activeTabId}
        value={activeRoute}
        routeLabel={formatRouteLabel(activeRoute.routeKey, safeActiveRouteIndex)}
        categories={categories}
        canEdit={canEdit}
        onChange={(nextValue) => {
          const nextTabs = routeTabs.map((candidate) =>
            candidate.id === activeRouteTab.id
              ? {
                  ...candidate,
                  value: nextValue,
                }
              : candidate,
          );
          commitTabs(nextTabs);
        }}
        onValidationChange={onValidationChange}
      />
    </div>
  );
};
