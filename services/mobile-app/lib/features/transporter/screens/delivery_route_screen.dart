import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';

final deliveryRouteProvider = FutureProvider.family<DeliveryRoute, String>((ref, id) {
  return ref.watch(logisticsRepositoryProvider).getDeliveryRoute(id);
});

class DeliveryRouteScreen extends ConsumerWidget {
  const DeliveryRouteScreen({super.key, required this.deliveryId});

  final String deliveryId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final routeAsync = ref.watch(deliveryRouteProvider(deliveryId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Route de livraison'),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => context.pop()),
      ),
      body: routeAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
                const SizedBox(height: 16),
                const Text('Impossible de charger la route', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600, color: AppTheme.textLight)),
                const SizedBox(height: 8),
                Text(err.toString(), style: const TextStyle(color: AppTheme.textLightSecondary), textAlign: TextAlign.center),
                const SizedBox(height: 24),
                ElevatedButton.icon(
                  onPressed: () => ref.invalidate(deliveryRouteProvider(deliveryId)),
                  icon: const Icon(Icons.refresh),
                  label: const Text('Réessayer'),
                ),
              ],
            ),
          ),
        ),
        data: (route) => _RouteContent(route: route),
      ),
    );
  }
}

class _RouteContent extends StatelessWidget {
  const _RouteContent({required this.route});
  final DeliveryRoute route;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _ProgressCard(route: route),
          const SizedBox(height: 20),
          const Text('Étapes', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textLight)),
          const SizedBox(height: 12),
          ...List.generate(route.steps.length, (i) {
            final step = route.steps[i];
            final isLast = i == route.steps.length - 1;
            final isCurrent = route.currentStep?.id == step.id;
            return _TimelineStep(step: step, isLast: isLast, isCurrent: isCurrent);
          }),
        ],
      ),
    );
  }
}

class _ProgressCard extends StatelessWidget {
  const _ProgressCard({required this.route});
  final DeliveryRoute route;

  @override
  Widget build(BuildContext context) {
    final pct = route.progressPercentage.clamp(0, 100).toDouble();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: AppTheme.primaryColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(8)),
                child: Text(route.trackingCode, style: const TextStyle(fontFamily: 'monospace', fontSize: 13, color: AppTheme.primaryLight, fontWeight: FontWeight.w600)),
              ),
              const Spacer(),
              _StatusChip(route.status),
            ]),
            const SizedBox(height: 16),
            Row(children: [
              Text('${route.completedSteps}/${route.totalSteps} étapes', style: const TextStyle(color: AppTheme.textLightSecondary, fontSize: 13)),
              const Spacer(),
              Text('${pct.toStringAsFixed(0)}%', style: const TextStyle(color: AppTheme.accentColor, fontWeight: FontWeight.bold)),
            ]),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: pct / 100,
                minHeight: 8,
                backgroundColor: AppTheme.dividerDark,
                valueColor: const AlwaysStoppedAnimation(AppTheme.accentColor),
              ),
            ),
            if (route.estimatedDelivery != null) ...[
              const SizedBox(height: 12),
              Row(children: [
                const Icon(Icons.schedule, size: 16, color: AppTheme.textLightSecondary),
                const SizedBox(width: 6),
                Text(
                  'Livraison estimée: ${_formatDate(route.estimatedDelivery!)}',
                  style: const TextStyle(fontSize: 13, color: AppTheme.textLightSecondary),
                ),
              ]),
            ],
          ],
        ),
      ),
    );
  }
}

class _TimelineStep extends StatelessWidget {
  const _TimelineStep({required this.step, required this.isLast, required this.isCurrent});
  final RouteStep step;
  final bool isLast;
  final bool isCurrent;

  @override
  Widget build(BuildContext context) {
    final color = _stepColor(step.status);
    final icon = _stepIcon(step.status);

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 40,
            child: Column(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: isCurrent ? color : color.withValues(alpha: 0.2),
                    shape: BoxShape.circle,
                    border: isCurrent ? Border.all(color: color, width: 2) : null,
                  ),
                  child: Icon(icon, size: 16, color: isCurrent ? Colors.white : color),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 2,
                      margin: const EdgeInsets.symmetric(vertical: 4),
                      color: step.status == 'completed' ? AppTheme.accentColor.withValues(alpha: 0.5) : AppTheme.dividerDark,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Container(
              margin: EdgeInsets.only(bottom: isLast ? 0 : 16),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: isCurrent ? color.withValues(alpha: 0.08) : AppTheme.surfaceDark,
                borderRadius: BorderRadius.circular(12),
                border: isCurrent ? Border.all(color: color.withValues(alpha: 0.3)) : null,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    if (step.stepNumber != null)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        margin: const EdgeInsets.only(right: 8),
                        decoration: BoxDecoration(color: AppTheme.dividerDark, borderRadius: BorderRadius.circular(6)),
                        child: Text('#${step.stepNumber}', style: const TextStyle(fontSize: 11, color: AppTheme.textLightSecondary)),
                      ),
                    if (step.type != null)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(color: AppTheme.primaryColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(6)),
                        child: Text(_formatType(step.type!), style: const TextStyle(fontSize: 11, color: AppTheme.primaryLight, fontWeight: FontWeight.w500)),
                      ),
                    const Spacer(),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(color: color.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(6)),
                      child: Text(_formatStatus(step.status), style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w500)),
                    ),
                  ]),
                  if (step.description != null) ...[
                    const SizedBox(height: 8),
                    Text(step.description!, style: const TextStyle(color: AppTheme.textLight, fontSize: 14)),
                  ],
                  if (step.relayPointName != null) ...[
                    const SizedBox(height: 6),
                    Row(children: [
                      const Icon(Icons.store, size: 14, color: AppTheme.successColor),
                      const SizedBox(width: 6),
                      Flexible(child: Text('${step.relayPointName}${step.relayPointCity != null ? ' – ${step.relayPointCity}' : ''}', style: const TextStyle(fontSize: 13, color: AppTheme.textLightSecondary))),
                    ]),
                  ],
                  if (step.handlerType != null || step.recipientType != null) ...[
                    const SizedBox(height: 6),
                    Row(children: [
                      const Icon(Icons.swap_horiz, size: 14, color: AppTheme.textLightSecondary),
                      const SizedBox(width: 6),
                      Text('${step.handlerType ?? '?'} → ${step.recipientType ?? '?'}', style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary)),
                    ]),
                  ],
                  if (step.completedAt != null || step.startedAt != null) ...[
                    const SizedBox(height: 6),
                    Row(children: [
                      const Icon(Icons.access_time, size: 14, color: AppTheme.textLightSecondary),
                      const SizedBox(width: 6),
                      Text(
                        step.completedAt != null ? 'Terminé: ${_formatDate(step.completedAt!)}' : 'Début: ${_formatDate(step.startedAt!)}',
                        style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
                      ),
                    ]),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip(this.status);
  final String status;

  @override
  Widget build(BuildContext context) {
    final color = _stepColor(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(8)),
      child: Text(_formatStatus(status), style: TextStyle(fontSize: 12, color: color, fontWeight: FontWeight.w500)),
    );
  }
}

Color _stepColor(String? status) {
  switch (status) {
    case 'completed': return AppTheme.accentColor;
    case 'active': case 'in_progress': return AppTheme.primaryLight;
    case 'failed': case 'cancelled': return AppTheme.errorColor;
    default: return AppTheme.textLightSecondary;
  }
}

IconData _stepIcon(String? status) {
  switch (status) {
    case 'completed': return Icons.check;
    case 'active': case 'in_progress': return Icons.play_arrow;
    case 'failed': return Icons.close;
    default: return Icons.circle_outlined;
  }
}

String _formatStatus(String? status) {
  switch (status) {
    case 'pending': return 'En attente';
    case 'active': case 'in_progress': return 'En cours';
    case 'completed': return 'Terminé';
    case 'failed': return 'Échoué';
    case 'cancelled': return 'Annulé';
    default: return status ?? 'N/A';
  }
}

String _formatType(String type) {
  switch (type) {
    case 'SELLER_DEPOSIT': return 'Dépôt vendeur';
    case 'INTRA_CITY_TRANSFER': return 'Transfert intra-ville';
    case 'INTER_CITY_TRANSPORT': return 'Transport inter-ville';
    case 'BUYER_PICKUP': return 'Retrait acheteur';
    case 'INTERMEDIATE': return 'Intermédiaire';
    case 'MANDATORY': return 'Obligatoire';
    default: return type;
  }
}

String _formatDate(DateTime dt) {
  return '${dt.day.toString().padLeft(2, '0')}/${dt.month.toString().padLeft(2, '0')}/${dt.year} ${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
}
