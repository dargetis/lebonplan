import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_delivery.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/app_scaffold.dart';
import '../../../app/widgets/delivery_status_badge.dart';
import 'my_agency_screen.dart';

final _agencyDeliveriesProvider =
    FutureProvider.autoDispose.family<List<AgencyDeliveryStep>, String?>(
  (ref, statusFilter) async {
    final agency = await ref.watch(myAgencyProvider.future);
    if (agency == null) throw Exception('Aucune agence trouvée');
    final repo = ref.watch(logisticsRepositoryProvider);
    return repo.getAgencyDeliveries(agency.id, status: statusFilter);
  },
);

class AgencyDeliveriesScreen extends ConsumerStatefulWidget {
  const AgencyDeliveriesScreen({super.key});

  @override
  ConsumerState<AgencyDeliveriesScreen> createState() =>
      _AgencyDeliveriesScreenState();
}

class _AgencyDeliveriesScreenState
    extends ConsumerState<AgencyDeliveriesScreen> {
  String? _statusFilter;

  static const _filterOptions = [
    (label: 'Tout', value: null),
    (label: 'En attente', value: 'pending'),
    (label: 'En cours', value: 'in_progress'),
    (label: 'Terminé', value: 'completed'),
    (label: 'Échec', value: 'failed'),
  ];

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(_agencyDeliveriesProvider(_statusFilter));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Livraisons agence'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.canPop(context)
              ? Navigator.pop(context)
              : context.go(AppRoutes.myAgency),
        ),
      ),
      body: Column(
        children: [
          // Filter chips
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
                  fallback: 'Impossible de charger les livraisons.',
                ),
                onRetry: () =>
                    ref.invalidate(_agencyDeliveriesProvider(_statusFilter)),
              ),
              data: (list) {
                if (list.isEmpty) {
                  return RefreshIndicator(
                    onRefresh: () async {
                      ref.invalidate(_agencyDeliveriesProvider(_statusFilter));
                      await ref.read(
                          _agencyDeliveriesProvider(_statusFilter).future);
                    },
                    child: ListView(
                      children: const [
                        SizedBox(height: 80),
                        EmptyStateWidget(
                          icon: Icons.local_shipping_outlined,
                          title: 'Aucune livraison',
                          subtitle:
                              'Aucune livraison ne correspond au filtre sélectionné.',
                        ),
                      ],
                    ),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(_agencyDeliveriesProvider(_statusFilter));
                    await ref
                        .read(_agencyDeliveriesProvider(_statusFilter).future);
                  },
                  child: ListView.separated(
                    padding: const EdgeInsets.all(12),
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 10),
                    itemBuilder: (_, i) => _DeliveryStepCard(step: list[i]),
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

class _DeliveryStepCard extends StatelessWidget {
  const _DeliveryStepCard({required this.step});
  final AgencyDeliveryStep step;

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
              const Icon(Icons.qr_code, color: AppTheme.primaryLight, size: 16),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  step.packageCode,
                  style: const TextStyle(
                    color: AppTheme.textLight,
                    fontWeight: FontWeight.w700,
                    fontFamily: 'monospace',
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              DeliveryStepStatusBadge(status: step.stepStatus),
            ],
          ),
          const SizedBox(height: 8),
          if (step.stepDescription != null) ...[
            Text(
              step.stepDescription!,
              style: const TextStyle(
                color: AppTheme.textLightSecondary,
                fontSize: 13,
                height: 1.3,
              ),
            ),
            const SizedBox(height: 6),
          ],
          Row(
            children: [
              if (step.relayPointName != null) ...[
                const Icon(Icons.store, color: AppTheme.textLightSecondary,
                    size: 14),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    step.relayPointName!,
                    style: const TextStyle(
                      color: AppTheme.textLightSecondary,
                      fontSize: 12,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ] else
                const Spacer(),
              if (step.stepHandlerType?.toUpperCase() == 'TRANSPORTER')
                const _HandlerChip(),
            ],
          ),
          if (step.handlerTransporterName != null) ...[
            const SizedBox(height: 4),
            Row(
              children: [
                const Icon(Icons.person, color: AppTheme.accentColor, size: 14),
                const SizedBox(width: 4),
                Text(
                  step.handlerTransporterName!,
                  style: const TextStyle(
                    color: AppTheme.accentColor,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _HandlerChip extends StatelessWidget {
  const _HandlerChip();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: AppTheme.accentColor.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(6),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.local_shipping, color: AppTheme.accentColor, size: 12),
          SizedBox(width: 4),
          Text(
            'Transporteur',
            style: TextStyle(
              color: AppTheme.accentColor,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
