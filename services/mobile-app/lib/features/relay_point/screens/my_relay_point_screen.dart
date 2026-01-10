import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';

/// Provider for user's relay points
final myRelayPointsProvider = FutureProvider<List<RelayPoint>>((ref) async {
  final authState = ref.watch(authProvider);
  final userId = authState.user?.id.toString();
  if (userId == null) return [];
  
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
          onPressed: () => context.pop(),
        ),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.white,
          tabs: const [
            Tab(text: 'Actuels'),
            Tab(text: 'Historique'),
            Tab(text: 'Tout'),
          ],
        ),
      ),
      body: relayPointsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
              const SizedBox(height: 16),
              const Text('Erreur de chargement'),
              ElevatedButton(
                onPressed: () => ref.invalidate(myRelayPointsProvider),
                child: const Text('Réessayer'),
              ),
            ],
          ),
        ),
        data: (relayPoints) {
          if (relayPoints.isEmpty) {
            return const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.store_outlined, size: 64, color: AppTheme.textSecondary),
                  SizedBox(height: 16),
                  Text('Aucun point relais'),
                  SizedBox(height: 8),
                  Text(
                    'Vous n\'êtes responsable d\'aucun point relais',
                    style: TextStyle(color: AppTheme.textSecondary),
                  ),
                ],
              ),
            );
          }

          // Auto-select first relay point if none selected
          final effectiveSelectedId = selectedId ?? relayPoints.first.id;
          if (selectedId == null) {
            Future.microtask(() {
              ref.read(selectedRelayPointIdProvider.notifier).state = relayPoints.first.id;
            });
          }

          return Column(
            children: [
              // Relay point selector
              Container(
                padding: const EdgeInsets.all(16),
                child: DropdownButtonFormField<String>(
                  value: effectiveSelectedId,
                  decoration: const InputDecoration(
                    labelText: 'Point relais',
                    prefixIcon: Icon(Icons.store),
                  ),
                  items: relayPoints.map((rp) {
                    return DropdownMenuItem(
                      value: rp.id,
                      child: Text('${rp.name} - ${rp.city ?? rp.address}'),
                    );
                  }).toList(),
                  onChanged: (value) {
                    ref.read(selectedRelayPointIdProvider.notifier).state = value;
                  },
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
      error: (error, _) => Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
            const SizedBox(height: 16),
            const Text('Erreur de chargement'),
            ElevatedButton(
              onPressed: () => ref.invalidate(packagesAtRelayPointProvider((relayPointId, status))),
              child: const Text('Réessayer'),
            ),
          ],
        ),
      ),
      data: (packages) {
        if (packages.isEmpty) {
          return Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.inbox_outlined, size: 64, color: AppTheme.textSecondary),
                const SizedBox(height: 16),
                Text(
                  status == 'current'
                      ? 'Aucun colis actuellement'
                      : status == 'history'
                          ? 'Aucun historique'
                          : 'Aucun colis',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: AppTheme.textSecondary,
                      ),
                ),
              ],
            ),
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
                        ),
                  ),
                ),
                _StatusBadge(status: package.stepStatus),
              ],
            ),
            if (package.packageDescription != null) ...[
              const SizedBox(height: 8),
              Text(
                package.packageDescription!,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.textSecondary,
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
                const Icon(Icons.swap_horiz, size: 16, color: AppTheme.textSecondary),
                const SizedBox(width: 4),
                Text(
                  '${package.stepHandlerType ?? 'N/A'} → ${package.stepRecipientType ?? 'N/A'}',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppTheme.textSecondary,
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

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    Color color;
    String label;

    switch (status) {
      case 'pending':
        color = AppTheme.textSecondary;
        label = 'En attente';
        break;
      case 'active':
        color = AppTheme.infoColor;
        label = 'En cours';
        break;
      case 'completed':
        color = AppTheme.successColor;
        label = 'Terminé';
        break;
      case 'failed':
        color = AppTheme.errorColor;
        label = 'Échoué';
        break;
      default:
        color = AppTheme.textSecondary;
        label = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w500),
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
        color: AppTheme.backgroundLight,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppTheme.textSecondary),
          const SizedBox(width: 4),
          Text(label, style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
        ],
      ),
    );
  }
}

