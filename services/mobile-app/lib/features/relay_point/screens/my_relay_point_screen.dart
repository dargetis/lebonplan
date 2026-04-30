import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';
import '../../../app/widgets/app_drawer.dart';
import '../../../app/widgets/app_scaffold.dart';
import '../../../app/widgets/delivery_status_badge.dart';
import '../../../app/widgets/kyc_status_badge.dart';

/// Provider for user's relay points
final myRelayPointsProvider = FutureProvider<List<RelayPoint>>((ref) async {
  final authState = ref.watch(authProvider);
  final userId = authState.user?.id.toString();
  if (userId == null) {
    throw Exception('Non authentifié');
  }
  
  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getRelayPointsByRepresentant(userId);
});

/// Selected relay point ID
final selectedRelayPointIdProvider = StateProvider<String?>((ref) => null);

/// Provider for packages at selected relay point
final packagesAtRelayPointProvider =
    FutureProvider.family<List<PackageAtRelayPoint>, (String, String)>((ref, params) async {
  final (relayPointId, status) = params;
  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getPackagesAtRelayPoint(relayPointId, status: status);
});

class MyRelayPointScreen extends ConsumerStatefulWidget {
  const MyRelayPointScreen({super.key});

  @override
  ConsumerState<MyRelayPointScreen> createState() => _MyRelayPointScreenState();
}

class _MyRelayPointScreenState extends ConsumerState<MyRelayPointScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _tabs = ['current', 'history', 'all'];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final relayPointsAsync = ref.watch(myRelayPointsProvider);
    final selectedId = ref.watch(selectedRelayPointIdProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon point relais'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (Navigator.canPop(context)) {
              Navigator.pop(context);
            } else {
              context.go(AppRoutes.home);
            }
          },
        ),
        actions: [
          if (relayPointsAsync.hasValue && relayPointsAsync.value!.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.edit_outlined),
              tooltip: 'Modifier le point relais',
              onPressed: () {
                final selected = relayPointsAsync.value!.firstWhere(
                  (rp) => rp.id == (selectedId ?? relayPointsAsync.value!.first.id),
                  orElse: () => relayPointsAsync.value!.first,
                );
                context.push(AppRoutes.editRelayPoint, extra: selected).then((result) {
                  if (result == true) ref.invalidate(myRelayPointsProvider);
                });
              },
            ),
        ],
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppTheme.accentColor,
          labelColor: AppTheme.textLight,
          unselectedLabelColor: AppTheme.textLightSecondary,
          tabs: const [
            Tab(text: 'Actuels'),
            Tab(text: 'Historique'),
            Tab(text: 'Tout'),
          ],
        ),
      ),
      drawer: const AppDrawer(),
      body: relayPointsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorStateWidget(
          message: 'Impossible de charger vos points relais',
          onRetry: () => ref.invalidate(myRelayPointsProvider),
        ),
        data: (relayPoints) {
          if (relayPoints.isEmpty) {
            return EmptyStateWidget(
              icon: Icons.store_outlined,
              title: 'Aucun point relais',
              subtitle: 'Vous n\'êtes responsable d\'aucun point relais',
              color: AppTheme.successColor,
            );
          }

          // Auto-select first relay point if none selected
          final effectiveSelectedId = selectedId ?? relayPoints.first.id;
          if (selectedId == null) {
            Future.microtask(() {
              ref.read(selectedRelayPointIdProvider.notifier).state = relayPoints.first.id;
            });
          }

          final selectedRp = relayPoints.firstWhere(
            (rp) => rp.id == effectiveSelectedId,
            orElse: () => relayPoints.first,
          );

          return Column(
            children: [
              // Relay point selector
              Container(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
                child: DropdownButtonFormField<String>(
                  initialValue: effectiveSelectedId,
                  isExpanded: true,
                  style: const TextStyle(color: AppTheme.textLight),
                  dropdownColor: AppTheme.surfaceDark,
                  decoration: const InputDecoration(
                    labelText: 'Point relais',
                    prefixIcon: Icon(Icons.store),
                  ),
                  items: relayPoints.map((rp) {
                    return DropdownMenuItem(
                      value: rp.id,
                      child: Text(
                        '${rp.name} - ${rp.city ?? rp.address}',
                        style: const TextStyle(color: AppTheme.textLight),
                        overflow: TextOverflow.ellipsis,
                      ),
                    );
                  }).toList(),
                  onChanged: (value) {
                    ref.read(selectedRelayPointIdProvider.notifier).state = value;
                  },
                ),
              ),
              // Status & KYC chips for the selected relay point
              if (selectedRp.kycStatus != null ||
                  selectedRp.status != RelayPointStatus.active)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      _RelayStatusChip(status: selectedRp.status),
                      if (selectedRp.kycStatus != null)
                        KycStatusBadge(status: selectedRp.kycStatus, compact: true),
                    ],
                  ),
                ),
              // Packages list
              Expanded(
                child: TabBarView(
                  controller: _tabController,
                  children: _tabs.map((status) {
                    return _PackagesList(
                      relayPointId: effectiveSelectedId,
                      status: status,
                    );
                  }).toList(),
                ),
              ),
            ],
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push(AppRoutes.scan),
        icon: const Icon(Icons.qr_code_scanner),
        label: const Text('Scanner'),
      ),
    );
  }
}

class _PackagesList extends ConsumerWidget {
  const _PackagesList({required this.relayPointId, required this.status});

  final String relayPointId;
  final String status;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final packagesAsync = ref.watch(packagesAtRelayPointProvider((relayPointId, status)));

    return packagesAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => ErrorStateWidget(
        message: 'Impossible de charger les colis',
        onRetry: () => ref.invalidate(packagesAtRelayPointProvider((relayPointId, status))),
      ),
      data: (packages) {
        if (packages.isEmpty) {
          return EmptyStateWidget(
            icon: Icons.inbox_outlined,
            title: status == 'current'
                ? 'Aucun colis actuellement'
                : status == 'history'
                    ? 'Aucun historique'
                    : 'Aucun colis',
            subtitle: 'Scannez un colis pour commencer',
            color: AppTheme.successColor,
          );
        }

        return RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(packagesAtRelayPointProvider((relayPointId, status)));
          },
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: packages.length,
            itemBuilder: (context, index) {
              final pkg = packages[index];
              return _PackageCard(package: pkg);
            },
          ),
        );
      },
    );
  }
}

class _PackageCard extends StatelessWidget {
  const _PackageCard({required this.package});

  final PackageAtRelayPoint package;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    package.packageCode,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.bold,
                          color: AppTheme.textLight,
                        ),
                  ),
                ),
                DeliveryStepStatusBadge(status: package.stepStatus),
              ],
            ),
            if (package.packageDescription != null) ...[
              const SizedBox(height: 8),
              Text(
                package.packageDescription!,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.textLightSecondary,
                    ),
              ),
            ],
            const SizedBox(height: 12),
            Row(
              children: [
                _InfoChip(
                  icon: Icons.scale,
                  label: '${package.packageWeightGrams ?? 0}g',
                ),
                const SizedBox(width: 8),
                _InfoChip(
                  icon: Icons.straighten,
                  label: '${package.packageHeightCm ?? 0}x${package.packageWidthCm ?? 0}cm',
                ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.swap_horiz, size: 16, color: AppTheme.textLightSecondary),
                const SizedBox(width: 4),
                Text(
                  '${package.stepHandlerType ?? 'N/A'} → ${package.stepRecipientType ?? 'N/A'}',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppTheme.textLightSecondary,
                      ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: AppTheme.successColor.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppTheme.textLightSecondary),
          const SizedBox(width: 4),
          Text(label, style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary)),
        ],
      ),
    );
  }
}

class _RelayStatusChip extends StatelessWidget {
  const _RelayStatusChip({required this.status});
  final String status;

  @override
  Widget build(BuildContext context) {
    final (color, label, icon) = switch (status) {
      RelayPointStatus.active => (
          AppTheme.successColor,
          'Actif',
          Icons.check_circle,
        ),
      RelayPointStatus.inactive => (
          AppTheme.textLightSecondary,
          'Inactif',
          Icons.do_not_disturb_on,
        ),
      RelayPointStatus.maintenance => (
          AppTheme.warningColor,
          'En maintenance',
          Icons.build,
        ),
      RelayPointStatus.full => (
          AppTheme.errorColor,
          'Capacité pleine',
          Icons.inventory,
        ),
      _ => (AppTheme.textLightSecondary, status, Icons.help_outline),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 12),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
                color: color, fontSize: 11, fontWeight: FontWeight.w500),
          ),
        ],
      ),
    );
  }
}
