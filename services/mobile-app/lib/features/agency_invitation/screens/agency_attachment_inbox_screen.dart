import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_invitation.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/theme/app_theme.dart';

final _agencyInboxProvider =
    FutureProvider.autoDispose<List<AgencyAttachmentRequest>>((ref) async {
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getAgencyAttachmentInbox();
});

class AgencyAttachmentInboxScreen extends ConsumerWidget {
  const AgencyAttachmentInboxScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final inboxAsync = ref.watch(_agencyInboxProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Demandes reçues')),
      body: inboxAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => _ErrorBlock(
          message: ApiErrorHandler.extract(e,
              fallback: 'Impossible de charger les demandes.'),
          onRetry: () => ref.invalidate(_agencyInboxProvider),
        ),
        data: (list) {
          if (list.isEmpty) {
            return RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(_agencyInboxProvider);
                await ref.read(_agencyInboxProvider.future);
              },
              child: ListView(
                padding: const EdgeInsets.all(24),
                children: const [SizedBox(height: 80), _EmptyState()],
              ),
            );
          }

          // Pending requests first, then everything else.
          final sorted = [...list]..sort((a, b) {
              if (a.isPending && !b.isPending) return -1;
              if (!a.isPending && b.isPending) return 1;
              return b.createdAt.compareTo(a.createdAt);
            });

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(_agencyInboxProvider);
              await ref.read(_agencyInboxProvider.future);
            },
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: sorted.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, i) => _InboxTile(
                request: sorted[i],
                onApprove: () => _approve(context, ref, sorted[i]),
                onReject: () => _reject(context, ref, sorted[i]),
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _approve(
    BuildContext context,
    WidgetRef ref,
    AgencyAttachmentRequest request,
  ) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Approuver ?',
            style: TextStyle(color: AppTheme.textLight)),
        content: Text(
          'Confirmer le rattachement de ${request.actorName} (${_actorLabel(request.actorType)}) à votre agence ?',
          style: const TextStyle(color: AppTheme.textLightSecondary, height: 1.4),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.successColor),
            child: const Text('Approuver'),
          ),
        ],
      ),
    );
    if (confirm != true || !context.mounted) return;

    try {
      final repo = ref.read(logisticsRepositoryProvider);
      await repo.approveAgencyAttachmentRequest(request.id);
      ref.invalidate(_agencyInboxProvider);
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Demande approuvée.'),
          backgroundColor: AppTheme.successColor,
        ),
      );
    } catch (e) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ApiErrorHandler.extract(e,
              fallback: 'Impossible d\'approuver la demande.')),
          backgroundColor: AppTheme.errorColor,
        ),
      );
    }
  }

  Future<void> _reject(
    BuildContext context,
    WidgetRef ref,
    AgencyAttachmentRequest request,
  ) async {
    final reasonCtl = TextEditingController();
    final reason = await showDialog<String?>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Rejeter la demande ?',
            style: TextStyle(color: AppTheme.textLight)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: reasonCtl,
              maxLines: 3,
              style: const TextStyle(color: AppTheme.textLight),
              decoration: const InputDecoration(
                hintText: 'Motif (optionnel)',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, null),
              child: const Text('Annuler')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, reasonCtl.text.trim()),
            style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.errorColor),
            child: const Text('Rejeter'),
          ),
        ],
      ),
    );
    if (reason == null || !context.mounted) return;

    try {
      final repo = ref.read(logisticsRepositoryProvider);
      await repo.rejectAgencyAttachmentRequest(
        request.id,
        reason: reason.isEmpty ? null : reason,
      );
      ref.invalidate(_agencyInboxProvider);
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Demande rejetée.'),
          backgroundColor: AppTheme.warningColor,
        ),
      );
    } catch (e) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ApiErrorHandler.extract(e,
              fallback: 'Impossible de rejeter la demande.')),
          backgroundColor: AppTheme.errorColor,
        ),
      );
    }
  }
}

String _actorLabel(String type) =>
    type == AgencyAttachmentActorType.transporter
        ? 'transporteur'
        : 'point relais';

class _InboxTile extends StatelessWidget {
  const _InboxTile({
    required this.request,
    required this.onApprove,
    required this.onReject,
  });

  final AgencyAttachmentRequest request;
  final VoidCallback onApprove;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) {
    final (color, label, icon) = _statusVisual(request.status);
    final isTransporter =
        request.actorType == AgencyAttachmentActorType.transporter;
    final actorIcon = isTransporter ? Icons.local_shipping : Icons.store;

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
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color:
                      (isTransporter ? AppTheme.accentColor : AppTheme.successColor)
                          .withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  actorIcon,
                  color: isTransporter ? AppTheme.accentColor : AppTheme.successColor,
                  size: 18,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      request.actorName,
                      style: const TextStyle(
                        color: AppTheme.textLight,
                        fontWeight: FontWeight.w700,
                        fontSize: 15,
                      ),
                    ),
                    Text(
                      _actorLabel(request.actorType),
                      style: const TextStyle(
                        color: AppTheme.textLightSecondary,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(icon, size: 12, color: color),
                    const SizedBox(width: 4),
                    Text(
                      label,
                      style: TextStyle(
                        color: color,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Code soumis : ${request.submittedCode} · ${_formatDate(request.createdAt)}',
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
              'Motif fourni : ${request.rejectionReason!}',
              style: const TextStyle(
                color: AppTheme.errorColor,
                fontSize: 12,
              ),
            ),
          ],
          if (request.isPending) ...[
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: onReject,
                    icon: const Icon(Icons.close, size: 16),
                    label: const Text('Rejeter'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppTheme.errorColor,
                      side: BorderSide(
                        color: AppTheme.errorColor.withValues(alpha: 0.4),
                      ),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: onApprove,
                    icon: const Icon(Icons.check, size: 16),
                    label: const Text('Approuver'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.successColor,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                  ),
                ),
              ],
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
        return (
          AppTheme.textLightSecondary,
          'Annulée',
          Icons.do_not_disturb_on,
        );
      default:
        return (AppTheme.textLightSecondary, status, Icons.help_outline);
    }
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return const Column(
      children: [
        Icon(Icons.mark_email_read_outlined,
            color: AppTheme.textLightSecondary, size: 64),
        SizedBox(height: 16),
        Text(
          'Aucune demande pour le moment',
          style: TextStyle(
            color: AppTheme.textLight,
            fontWeight: FontWeight.w700,
            fontSize: 18,
          ),
        ),
        SizedBox(height: 8),
        Text(
          'Partagez votre code d\'invitation pour permettre aux transporteurs et points relais de demander leur rattachement.',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: AppTheme.textLightSecondary,
            height: 1.4,
          ),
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
