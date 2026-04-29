import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/delivery.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';
import '../../../app/widgets/app_drawer.dart';
import '../../../app/widgets/app_scaffold.dart';

/// Provider for delivery steps
final deliveryStepsProvider = FutureProvider.family<List<DeliveryStep>, String>((ref, status) async {
  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getMyDeliverySteps(status: status);
});

class MyDeliveriesScreen extends ConsumerStatefulWidget {
  const MyDeliveriesScreen({super.key});

  @override
  ConsumerState<MyDeliveriesScreen> createState() => _MyDeliveriesScreenState();
}

class _MyDeliveriesScreenState extends ConsumerState<MyDeliveriesScreen>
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
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mes livraisons'),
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
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppTheme.accentColor,
          labelColor: AppTheme.textLight,
          unselectedLabelColor: AppTheme.textLightSecondary,
          tabs: const [
            Tab(text: 'En cours'),
            Tab(text: 'Historique'),
            Tab(text: 'Tout'),
          ],
        ),
      ),
      drawer: const AppDrawer(),
      body: TabBarView(
        controller: _tabController,
        children: _tabs.map((status) => _DeliveryList(status: status)).toList(),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push(AppRoutes.scan),
        icon: const Icon(Icons.qr_code_scanner),
        label: const Text('Scanner'),
      ),
    );
  }
}

class _DeliveryList extends ConsumerWidget {
  const _DeliveryList({required this.status});

  final String status;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final stepsAsync = ref.watch(deliveryStepsProvider(status));

    return stepsAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => ErrorStateWidget(
        message: 'Impossible de charger les livraisons',
        onRetry: () => ref.invalidate(deliveryStepsProvider(status)),
      ),
      data: (steps) {
        if (steps.isEmpty) {
          return EmptyStateWidget(
            icon: Icons.inbox_outlined,
            title: status == 'current'
                ? 'Aucune livraison en cours'
                : status == 'history'
                    ? 'Aucun historique'
                    : 'Aucune livraison',
            subtitle: 'Scannez un colis pour commencer',
            color: AppTheme.primaryLight,
          );
        }

        return RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(deliveryStepsProvider(status));
          },
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: steps.length,
            itemBuilder: (context, index) {
              final step = steps[index];
              return _DeliveryCard(step: step);
            },
          ),
        );
      },
    );
  }
}

class _DeliveryCard extends StatelessWidget {
  const _DeliveryCard({required this.step});

  final DeliveryStep step;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: step.deliveryId != null && step.deliveryId!.isNotEmpty
            ? () => context.push('${AppRoutes.deliveryRoute}?id=${step.deliveryId}')
            : null,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      step.packageCode,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                            color: AppTheme.textLight,
                          ),
                    ),
                  ),
                  _StatusBadge(status: step.stepStatus),
                ],
              ),
              if (step.stepDescription != null) ...[
                const SizedBox(height: 8),
                Text(
                  step.stepDescription!,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppTheme.textLightSecondary,
                      ),
                ),
              ],
              const SizedBox(height: 12),
              Row(
                children: [
                  _InfoChip(icon: Icons.scale, label: '${step.packageWeightGrams ?? 0}g'),
                  const SizedBox(width: 8),
                  _InfoChip(icon: Icons.straighten, label: '${step.packageHeightCm ?? 0}x${step.packageWidthCm ?? 0}cm'),
                ],
              ),
              if (step.relayPointName != null) ...[
                const SizedBox(height: 8),
                Row(children: [
                  const Icon(Icons.store, size: 16, color: AppTheme.textLightSecondary),
                  const SizedBox(width: 4),
                  Flexible(
                    child: Text(
                      '${step.relayPointName} - ${step.relayPointCity ?? ''}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppTheme.textLightSecondary),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ]),
              ],
              if (step.deliveryEstimatedEnd != null) ...[
                const SizedBox(height: 8),
                Row(children: [
                  const Icon(Icons.schedule, size: 16, color: AppTheme.textLightSecondary),
                  const SizedBox(width: 4),
                  Text(
                    'Livraison estimée: ${_formatDate(step.deliveryEstimatedEnd!)}',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppTheme.textLightSecondary),
                  ),
                ]),
              ],
              if (step.deliveryId != null && step.deliveryId!.isNotEmpty) ...[
                const SizedBox(height: 10),
                Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                  TextButton.icon(
                    onPressed: () => context.push('${AppRoutes.deliveryRoute}?id=${step.deliveryId}'),
                    icon: const Icon(Icons.route, size: 16),
                    label: const Text('Voir la route', style: TextStyle(fontSize: 13)),
                    style: TextButton.styleFrom(foregroundColor: AppTheme.primaryLight, padding: const EdgeInsets.symmetric(horizontal: 12)),
                  ),
                  const SizedBox(width: 4),
                  TextButton.icon(
                    onPressed: () => context.push('${AppRoutes.tracking}?code=${step.packageCode}'),
                    icon: const Icon(Icons.search, size: 16),
                    label: const Text('Suivi', style: TextStyle(fontSize: 13)),
                    style: TextButton.styleFrom(foregroundColor: AppTheme.warningColor, padding: const EdgeInsets.symmetric(horizontal: 12)),
                  ),
                ]),
              ],
            ],
          ),
        ),
      ),
    );
  }

  String _formatDate(DateTime date) {
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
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
        color = AppTheme.textLightSecondary;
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
        color = AppTheme.textLightSecondary;
        label = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 12,
          fontWeight: FontWeight.w500,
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
        color: AppTheme.primaryColor.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppTheme.textLightSecondary),
          const SizedBox(width: 4),
          Text(
            label,
            style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
          ),
        ],
      ),
    );
  }
}
