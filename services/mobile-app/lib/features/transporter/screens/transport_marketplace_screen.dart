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

final _marketplaceProvider =
    FutureProvider.autoDispose<List<AgencyDeliveryStep>>((ref) async {
  final transporterId = await ref.watch(myTransporterIdProvider.future);
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getTransportTaskMarketplace(transporterId: transporterId);
});

class TransportMarketplaceScreen extends ConsumerWidget {
  const TransportMarketplaceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tasksAsync = ref.watch(_marketplaceProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tâches disponibles'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.canPop(context)
              ? Navigator.pop(context)
              : context.go(AppRoutes.home),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(_marketplaceProvider),
          ),
        ],
      ),
      body: tasksAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateWidget(
          message: ApiErrorHandler.extract(
            e,
            fallback: 'Impossible de charger le marketplace.',
          ),
          onRetry: () => ref.invalidate(_marketplaceProvider),
        ),
        data: (tasks) {
          if (tasks.isEmpty) {
            return RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(_marketplaceProvider);
                await ref.read(_marketplaceProvider.future);
              },
              child: ListView(
                children: const [
                  SizedBox(height: 80),
                  EmptyStateWidget(
                    icon: Icons.search_off,
                    title: 'Aucune tâche disponible',
                    subtitle:
                        'Il n\'y a pas de transport relay-to-relay à réclamer pour le moment. Vérifiez plus tard.',
                  ),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(_marketplaceProvider);
              await ref.read(_marketplaceProvider.future);
            },
            child: ListView.separated(
              padding: const EdgeInsets.all(12),
              itemCount: tasks.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (_, i) => _MarketTaskCard(
                task: tasks[i],
                onClaim: () => _claim(context, ref, tasks[i]),
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _claim(
    BuildContext context,
    WidgetRef ref,
    AgencyDeliveryStep task,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Prendre cette tâche ?',
            style: TextStyle(color: AppTheme.textLight)),
        content: Text(
          'Confirmer la prise en charge du transport pour le colis ${task.packageCode} ?',
          style: const TextStyle(
              color: AppTheme.textLightSecondary, height: 1.4),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.accentColor,
                foregroundColor: AppTheme.secondaryColor),
            child: const Text('Confirmer'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;

    try {
      final repo = ref.read(logisticsRepositoryProvider);
      await repo.claimTransportTask(
        deliveryId: task.deliveryId,
        stepId: task.stepId,
      );
      ref.invalidate(_marketplaceProvider);
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
              'Tâche réclamée ! Colis ${task.packageCode} maintenant dans vos livraisons.'),
          backgroundColor: AppTheme.successColor,
        ),
      );
    } catch (e) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ApiErrorHandler.extract(
            e,
            fallback: 'Impossible de prendre cette tâche.',
            overrides: const {
              409: 'Cette tâche a déjà été prise par un autre transporteur.',
              403: 'Vous n\'êtes pas autorisé à réclamer cette tâche.',
            },
          )),
          backgroundColor: AppTheme.errorColor,
        ),
      );
    }
  }
}

class _MarketTaskCard extends StatelessWidget {
  const _MarketTaskCard({required this.task, required this.onClaim});

  final AgencyDeliveryStep task;
  final VoidCallback onClaim;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: AppTheme.accentColor.withValues(alpha: 0.3),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.accentColor.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.swap_horiz,
                    color: AppTheme.accentColor, size: 18),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      task.packageCode,
                      style: const TextStyle(
                        color: AppTheme.textLight,
                        fontWeight: FontWeight.w700,
                        fontFamily: 'monospace',
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (task.stepDescription != null)
                      Text(
                        task.stepDescription!,
                        style: const TextStyle(
                          color: AppTheme.textLightSecondary,
                          fontSize: 12,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                  ],
                ),
              ),
              DeliveryStepStatusBadge(status: task.stepStatus),
            ],
          ),
          const SizedBox(height: 10),
          if (task.relayPointName != null)
            Row(
              children: [
                const Icon(Icons.store, color: AppTheme.textLightSecondary,
                    size: 14),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    task.relayPointCity != null
                        ? '${task.relayPointName!} · ${task.relayPointCity!}'
                        : task.relayPointName!,
                    style: const TextStyle(
                      color: AppTheme.textLightSecondary,
                      fontSize: 12,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
          if (task.packageWeightGrams != null) ...[
            const SizedBox(height: 4),
            Row(
              children: [
                const Icon(Icons.scale, color: AppTheme.textLightSecondary,
                    size: 14),
                const SizedBox(width: 4),
                Text(
                  '${(task.packageWeightGrams! / 1000).toStringAsFixed(1)} kg',
                  style: const TextStyle(
                    color: AppTheme.textLightSecondary,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ],
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: onClaim,
              icon: const Icon(Icons.check_circle_outline, size: 18),
              label: const Text('Prendre cette tâche'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.accentColor,
                foregroundColor: AppTheme.secondaryColor,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                textStyle: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
