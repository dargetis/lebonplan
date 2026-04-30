import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_delivery.dart';
import '../../../app/providers/my_profile_provider.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/app_scaffold.dart';
import '../../../app/widgets/delivery_status_badge.dart';

final _myPackagesProvider =
    FutureProvider.autoDispose.family<List<TransporterPackage>, String?>(
  (ref, statusFilter) async {
    final transporterId =
        await ref.watch(myTransporterIdProvider.future);
    final repo = ref.watch(logisticsRepositoryProvider);
    return repo.getMyPackages(
      status: statusFilter ?? 'all',
      transporterId: transporterId,
    );
  },
);

class MyPackagesScreen extends ConsumerStatefulWidget {
  const MyPackagesScreen({super.key});

  @override
  ConsumerState<MyPackagesScreen> createState() => _MyPackagesScreenState();
}

class _MyPackagesScreenState extends ConsumerState<MyPackagesScreen> {
  String? _statusFilter;

  static const _filterOptions = [
    (label: 'Tout', value: null),
    (label: 'En cours', value: 'in_progress'),
    (label: 'Terminé', value: 'completed'),
    (label: 'Échec', value: 'failed'),
  ];

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(_myPackagesProvider(_statusFilter));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mes colis'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.canPop(context)
              ? Navigator.pop(context)
              : context.go(AppRoutes.home),
        ),
      ),
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
            child: Row(
              children: _filterOptions.map((opt) {
                final selected = _statusFilter == opt.value;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(
                    label: Text(opt.label),
                    selected: selected,
                    onSelected: (_) =>
                        setState(() => _statusFilter = opt.value),
                    backgroundColor: AppTheme.surfaceDark,
                    selectedColor: AppTheme.primaryColor.withValues(alpha: 0.25),
                    labelStyle: TextStyle(
                      color: selected
                          ? AppTheme.primaryLight
                          : AppTheme.textLightSecondary,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.normal,
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
          Expanded(
            child: async.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => ErrorStateWidget(
                message: ApiErrorHandler.extract(
                  e,
                  fallback: 'Impossible de charger vos colis.',
                ),
                onRetry: () =>
                    ref.invalidate(_myPackagesProvider(_statusFilter)),
              ),
              data: (packages) {
                if (packages.isEmpty) {
                  return RefreshIndicator(
                    onRefresh: () async {
                      ref.invalidate(_myPackagesProvider(_statusFilter));
                      await ref
                          .read(_myPackagesProvider(_statusFilter).future);
                    },
                    child: ListView(
                      children: const [
                        SizedBox(height: 80),
                        EmptyStateWidget(
                          icon: Icons.inventory_2_outlined,
                          title: 'Aucun colis',
                          subtitle:
                              'Vous n\'avez pas encore de colis assignés pour ce filtre.',
                        ),
                      ],
                    ),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(_myPackagesProvider(_statusFilter));
                    await ref.read(_myPackagesProvider(_statusFilter).future);
                  },
                  child: ListView.separated(
                    padding: const EdgeInsets.all(12),
                    itemCount: packages.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 10),
                    itemBuilder: (_, i) =>
                        _PackageCard(package: packages[i]),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _PackageCard extends StatelessWidget {
  const _PackageCard({required this.package});
  final TransporterPackage package;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.inventory_2, color: AppTheme.primaryLight, size: 18),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  package.packageCode,
                  style: const TextStyle(
                    color: AppTheme.textLight,
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                    fontFamily: 'monospace',
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              DeliveryStepStatusBadge(
                status: package.currentStepStatus ?? package.packageStatus,
              ),
            ],
          ),
          const SizedBox(height: 8),
          if (package.currentStepDescription != null)
            Text(
              package.currentStepDescription!,
              style: const TextStyle(
                color: AppTheme.textLightSecondary,
                fontSize: 13,
                height: 1.3,
              ),
            ),
          const Divider(color: AppTheme.dividerDark, height: 16),
          Wrap(
            spacing: 12,
            children: [
              if (package.packageWeightGrams != null)
                _InfoChip(
                  icon: Icons.scale,
                  label:
                      '${(package.packageWeightGrams! / 1000).toStringAsFixed(1)} kg',
                ),
              if (package.relayPointName != null)
                _InfoChip(
                  icon: Icons.store,
                  label: package.relayPointName!,
                ),
              if (package.estimatedEnd != null)
                _InfoChip(
                  icon: Icons.schedule,
                  label: _formatDate(package.estimatedEnd!),
                ),
            ],
          ),
        ],
      ),
    );
  }

  String _formatDate(DateTime d) =>
      '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, color: AppTheme.textLightSecondary, size: 13),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
            color: AppTheme.textLightSecondary,
            fontSize: 12,
          ),
          overflow: TextOverflow.ellipsis,
        ),
      ],
    );
  }
}
