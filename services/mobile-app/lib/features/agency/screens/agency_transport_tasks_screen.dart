import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_delivery.dart';
import '../../../app/models/transporter.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/app_scaffold.dart';
import '../../../app/widgets/delivery_status_badge.dart';
import 'my_agency_screen.dart';

final _agencyTransportTasksProvider =
    FutureProvider.autoDispose<List<AgencyDeliveryStep>>((ref) async {
  final agency = await ref.watch(myAgencyProvider.future);
  if (agency == null) throw Exception('Aucune agence trouvée');
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getAgencyTransportTasks(agency.id);
});

final _agencyTransportersForAssignProvider =
    FutureProvider.autoDispose<List<Transporter>>((ref) async {
  final agency = await ref.watch(myAgencyProvider.future);
  if (agency == null) return [];
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getAgencyTransporters(agency.id);
});

class AgencyTransportTasksScreen extends ConsumerWidget {
  const AgencyTransportTasksScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tasksAsync = ref.watch(_agencyTransportTasksProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Transport relay-to-relay'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.canPop(context)
              ? Navigator.pop(context)
              : context.go(AppRoutes.myAgency),
        ),
      ),
      body: tasksAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateWidget(
          message: ApiErrorHandler.extract(
            e,
            fallback: 'Impossible de charger les tâches.',
          ),
          onRetry: () => ref.invalidate(_agencyTransportTasksProvider),
        ),
        data: (tasks) {
          if (tasks.isEmpty) {
            return RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(_agencyTransportTasksProvider);
                await ref.read(_agencyTransportTasksProvider.future);
              },
              child: ListView(
                children: const [
                  SizedBox(height: 80),
                  EmptyStateWidget(
                    icon: Icons.route_outlined,
                    title: 'Aucune tâche',
                    subtitle:
                        'Aucun transport relay-to-relay à affecter pour le moment.',
                  ),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(_agencyTransportTasksProvider);
              await ref.read(_agencyTransportTasksProvider.future);
            },
            child: ListView.separated(
              padding: const EdgeInsets.all(12),
              itemCount: tasks.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (_, i) => _TaskCard(
                task: tasks[i],
                onAssign: () => _openAssignSheet(context, ref, tasks[i]),
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _openAssignSheet(
    BuildContext context,
    WidgetRef ref,
    AgencyDeliveryStep task,
  ) async {
    final agency = await ref.read(myAgencyProvider.future);
    if (agency == null || !context.mounted) return;

    final transporters =
        ref.read(_agencyTransportersForAssignProvider).valueOrNull ?? [];

    if (!context.mounted) return;
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _AssignTransporterSheet(
        task: task,
        agencyId: agency.id,
        transporters: transporters,
        onSuccess: () => ref.invalidate(_agencyTransportTasksProvider),
      ),
    );
  }
}

class _TaskCard extends StatelessWidget {
  const _TaskCard({required this.task, required this.onAssign});

  final AgencyDeliveryStep task;
  final VoidCallback onAssign;

  @override
  Widget build(BuildContext context) {
    final isAssigned = task.stepHandlerId?.isNotEmpty == true;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isAssigned
              ? AppTheme.successColor.withValues(alpha: 0.3)
              : AppTheme.warningColor.withValues(alpha: 0.3),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.swap_horiz, color: AppTheme.primaryLight, size: 16),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  task.packageCode,
                  style: const TextStyle(
                    color: AppTheme.textLight,
                    fontWeight: FontWeight.w700,
                    fontFamily: 'monospace',
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              DeliveryStepStatusBadge(status: task.stepStatus),
            ],
          ),
          const SizedBox(height: 8),
          if (task.stepDescription != null)
            Text(
              task.stepDescription!,
              style: const TextStyle(
                color: AppTheme.textLightSecondary,
                fontSize: 13,
              ),
            ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isAssigned
                          ? 'Transporteur : ${task.handlerTransporterName ?? task.stepHandlerId}'
                          : 'Non assigné',
                      style: TextStyle(
                        color: isAssigned
                            ? AppTheme.successColor
                            : AppTheme.warningColor,
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
              ElevatedButton.icon(
                onPressed: onAssign,
                icon: Icon(
                  isAssigned ? Icons.person_search : Icons.person_add,
                  size: 16,
                ),
                label: Text(isAssigned ? 'Réaffecter' : 'Assigner'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: isAssigned
                      ? AppTheme.warningColor
                      : AppTheme.primaryColor,
                  foregroundColor: isAssigned ? AppTheme.secondaryColor : Colors.white,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  textStyle: const TextStyle(fontSize: 13),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _AssignTransporterSheet extends ConsumerStatefulWidget {
  const _AssignTransporterSheet({
    required this.task,
    required this.agencyId,
    required this.transporters,
    required this.onSuccess,
  });

  final AgencyDeliveryStep task;
  final String agencyId;
  final List<Transporter> transporters;
  final VoidCallback onSuccess;

  @override
  ConsumerState<_AssignTransporterSheet> createState() =>
      _AssignTransporterSheetState();
}

class _AssignTransporterSheetState
    extends ConsumerState<_AssignTransporterSheet> {
  String? _selectedTransporterId;
  bool _submitting = false;

  Future<void> _submit() async {
    if (_selectedTransporterId == null) return;
    setState(() => _submitting = true);
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final isAssigned = widget.task.stepHandlerId?.isNotEmpty == true;
      if (isAssigned) {
        await repo.reassignAgencyTransporter(
          agencyId: widget.agencyId,
          deliveryId: widget.task.deliveryId,
          stepId: widget.task.stepId,
          newTransporterId: _selectedTransporterId!,
        );
      } else {
        await repo.assignAgencyTransporter(
          agencyId: widget.agencyId,
          deliveryId: widget.task.deliveryId,
          stepId: widget.task.stepId,
          newTransporterId: _selectedTransporterId!,
        );
      }
      widget.onSuccess();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Transporteur assigné avec succès.'),
          backgroundColor: AppTheme.successColor,
        ),
      );
      Navigator.pop(context);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ApiErrorHandler.extract(
            e,
            fallback: 'Impossible d\'assigner ce transporteur.',
            overrides: const {
              403: 'Ce transporteur n\'appartient pas à votre agence.',
              404: 'Transporteur ou étape introuvable.',
              409: 'Ce transporteur est déjà assigné à cette étape.',
            },
          )),
          backgroundColor: AppTheme.errorColor,
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppTheme.surfaceDark,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom + 16,
        top: 12,
        left: 20,
        right: 20,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppTheme.dividerDark,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            widget.task.stepHandlerId?.isNotEmpty == true
                ? 'Réaffecter le transporteur'
                : 'Assigner un transporteur',
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: AppTheme.textLight,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Colis : ${widget.task.packageCode}',
            style: const TextStyle(
              color: AppTheme.textLightSecondary,
              fontSize: 13,
              fontFamily: 'monospace',
            ),
          ),
          const SizedBox(height: 16),
          if (widget.transporters.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 20),
              child: Center(
                child: Text(
                  'Aucun transporteur disponible dans votre agence.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppTheme.textLightSecondary),
                ),
              ),
            )
          else ...[
            ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.of(context).size.height * 0.4,
              ),
              child: ListView.builder(
                shrinkWrap: true,
                itemCount: widget.transporters.length,
                itemBuilder: (_, i) {
                  final t = widget.transporters[i];
                  final selected = _selectedTransporterId == t.id;
                  return ListTile(
                    onTap: () =>
                        setState(() => _selectedTransporterId = t.id),
                    leading: Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: AppTheme.primaryColor
                            .withValues(alpha: selected ? 0.3 : 0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(
                        Icons.local_shipping,
                        color: selected
                            ? AppTheme.primaryLight
                            : AppTheme.textLightSecondary,
                        size: 20,
                      ),
                    ),
                    title: Text(
                      t.name,
                      style: TextStyle(
                        color: selected
                            ? AppTheme.primaryLight
                            : AppTheme.textLight,
                        fontWeight: selected
                            ? FontWeight.w700
                            : FontWeight.normal,
                      ),
                    ),
                    subtitle: t.type.isNotEmpty
                        ? Text(
                            t.type,
                            style: const TextStyle(
                              color: AppTheme.textLightSecondary,
                              fontSize: 12,
                            ),
                          )
                        : null,
                    trailing: selected
                        ? const Icon(Icons.check_circle,
                            color: AppTheme.primaryLight)
                        : null,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed:
                    (_selectedTransporterId != null && !_submitting)
                        ? _submit
                        : null,
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                child: _submitting
                    ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text(
                        'Confirmer',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
              ),
            ),
          ],
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}
