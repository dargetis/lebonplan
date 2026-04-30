import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_invitation.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

final _myRequestsProvider =
    FutureProvider.autoDispose<List<AgencyAttachmentRequest>>((ref) async {
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getMyAgencyAttachmentRequests();
});

class MyAgencyRequestsScreen extends ConsumerWidget {
  const MyAgencyRequestsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final requestsAsync = ref.watch(_myRequestsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mes demandes d\'agence'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_business_outlined),
            tooltip: 'Nouvelle demande',
            onPressed: () => context.push(AppRoutes.joinAgency),
          ),
        ],
      ),
      body: requestsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => _ErrorBlock(
          message: ApiErrorHandler.extract(e,
              fallback: 'Impossible de charger vos demandes.'),
          onRetry: () => ref.invalidate(_myRequestsProvider),
        ),
        data: (list) {
          if (list.isEmpty) {
            return RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(_myRequestsProvider);
                await ref.read(_myRequestsProvider.future);
              },
              child: ListView(
                padding: const EdgeInsets.all(24),
                children: const [
                  SizedBox(height: 80),
                  _EmptyState(),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(_myRequestsProvider);
              await ref.read(_myRequestsProvider.future);
            },
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: list.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, i) => _RequestTile(
                request: list[i],
                onCancel: () async {
                  final confirm = await showDialog<bool>(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      backgroundColor: AppTheme.surfaceDark,
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16)),
                      title: const Text('Annuler la demande ?',
                          style: TextStyle(color: AppTheme.textLight)),
                      content: const Text(
                        'Vous pourrez en envoyer une nouvelle plus tard.',
                        style: TextStyle(color: AppTheme.textLightSecondary),
                      ),
                      actions: [
                        TextButton(
                            onPressed: () => Navigator.pop(ctx, false),
                            child: const Text('Garder')),
                        ElevatedButton(
                          onPressed: () => Navigator.pop(ctx, true),
                          style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.errorColor),
                          child: const Text('Annuler la demande'),
                        ),
                      ],
                    ),
                  );
                  if (confirm != true || !context.mounted) return;
                  try {
                    final repo = ref.read(logisticsRepositoryProvider);
                    await repo.cancelAgencyAttachmentRequest(list[i].id);
                    ref.invalidate(_myRequestsProvider);
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Demande annulée.'),
                        backgroundColor: AppTheme.successColor,
                      ),
                    );
                  } catch (e) {
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(ApiErrorHandler.extract(e,
                            fallback: 'Échec de l\'annulation.')),
                        backgroundColor: AppTheme.errorColor,
                      ),
                    );
                  }
                },
              ),
            ),
          );
        },
      ),
    );
  }
}

class _RequestTile extends StatelessWidget {
  const _RequestTile({required this.request, required this.onCancel});

  final AgencyAttachmentRequest request;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    final (color, label, icon) = _statusVisual(request.status);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: color, size: 18),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                    color: color,
                    fontWeight: FontWeight.w700,
                    fontSize: 12),
              ),
              const Spacer(),
              Text(
                _formatDate(request.createdAt),
                style: const TextStyle(
                  fontSize: 11,
                  color: AppTheme.textLightSecondary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            request.agencyName,
            style: const TextStyle(
              color: AppTheme.textLight,
              fontWeight: FontWeight.w700,
              fontSize: 16,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Code utilisé : ${request.submittedCode}',
            style: const TextStyle(
              color: AppTheme.textLightSecondary,
              fontSize: 12,
              fontFamily: 'monospace',
            ),
          ),
          if (request.isRejected &&
              (request.rejectionReason?.isNotEmpty ?? false)) ...[
            const SizedBox(height: 8),
            Text(
              'Motif : ${request.rejectionReason!}',
              style: const TextStyle(
                color: AppTheme.errorColor,
                fontSize: 12,
              ),
            ),
          ],
          if (request.isPending) ...[
            const SizedBox(height: 12),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: onCancel,
                icon: const Icon(Icons.cancel_outlined, size: 18),
                label: const Text('Annuler'),
                style: TextButton.styleFrom(
                  foregroundColor: AppTheme.errorColor,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  String _formatDate(DateTime d) =>
      '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';

  (Color, String, IconData) _statusVisual(String status) {
    switch (status) {
      case AgencyAttachmentStatus.pending:
        return (AppTheme.warningColor, 'En attente', Icons.hourglass_empty);
      case AgencyAttachmentStatus.approved:
        return (AppTheme.successColor, 'Approuvée', Icons.check_circle);
      case AgencyAttachmentStatus.rejected:
        return (AppTheme.errorColor, 'Rejetée', Icons.cancel);
      case AgencyAttachmentStatus.cancelled:
        return (AppTheme.textLightSecondary, 'Annulée', Icons.do_not_disturb_on);
      default:
        return (AppTheme.textLightSecondary, status, Icons.help_outline);
    }
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        const Icon(Icons.inbox, color: AppTheme.textLightSecondary, size: 64),
        const SizedBox(height: 16),
        const Text(
          'Aucune demande envoyée',
          style: TextStyle(
            color: AppTheme.textLight,
            fontWeight: FontWeight.w700,
            fontSize: 18,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Demandez à une agence son code d\'invitation pour rejoindre son réseau.',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: AppTheme.textLightSecondary,
            height: 1.4,
          ),
        ),
        const SizedBox(height: 16),
        ElevatedButton.icon(
          onPressed: () => Navigator.of(context).pop(),
          icon: const Icon(Icons.arrow_back),
          label: const Text('Retour'),
        ),
      ],
    );
  }
}

class _ErrorBlock extends StatelessWidget {
  const _ErrorBlock({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline,
                color: AppTheme.errorColor, size: 40),
            const SizedBox(height: 12),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppTheme.textLight),
            ),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh),
              label: const Text('Réessayer'),
            ),
          ],
        ),
      ),
    );
  }
}
