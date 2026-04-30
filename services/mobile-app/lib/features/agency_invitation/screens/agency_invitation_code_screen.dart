import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency_invitation.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

/// Provider that fetches the active agency invitation code.
final agencyInvitationCodeProvider =
    FutureProvider.autoDispose<AgencyInvitationCode>((ref) async {
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getMyAgencyInvitationCode();
});

/// Screen for the `agency_owner` role : displays the active invitation code,
/// allows regeneration and shares the code with prospective transporters or
/// relay points.
class AgencyInvitationCodeScreen extends ConsumerStatefulWidget {
  const AgencyInvitationCodeScreen({super.key});

  @override
  ConsumerState<AgencyInvitationCodeScreen> createState() =>
      _AgencyInvitationCodeScreenState();
}

class _AgencyInvitationCodeScreenState
    extends ConsumerState<AgencyInvitationCodeScreen> {
  bool _regenerating = false;

  Future<void> _regenerate() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Régénérer le code',
            style: TextStyle(color: AppTheme.textLight)),
        content: const Text(
          'L\'ancien code sera invalidé immédiatement. Les liens déjà partagés ne fonctionneront plus.',
          style: TextStyle(color: AppTheme.textLightSecondary, height: 1.4),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.warningColor),
            child: const Text('Régénérer'),
          ),
        ],
      ),
    );
    if (confirm != true) return;

    setState(() => _regenerating = true);
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      await repo.regenerateMyAgencyInvitationCode();
      ref.invalidate(agencyInvitationCodeProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Code régénéré.'),
          backgroundColor: AppTheme.successColor,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(ApiErrorHandler.extract(e,
              fallback: 'Impossible de régénérer le code.')),
          backgroundColor: AppTheme.errorColor,
        ),
      );
    } finally {
      if (mounted) setState(() => _regenerating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final codeAsync = ref.watch(agencyInvitationCodeProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Code d\'invitation'),
        actions: [
          IconButton(
            icon: const Icon(Icons.inbox_outlined),
            tooltip: 'Demandes reçues',
            onPressed: () => context.push(AppRoutes.agencyAttachmentInbox),
          ),
        ],
      ),
      body: codeAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.error_outline,
                    color: AppTheme.errorColor, size: 40),
                const SizedBox(height: 12),
                Text(
                  ApiErrorHandler.extract(e,
                      fallback: 'Impossible de charger le code.'),
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: AppTheme.textLight),
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: () =>
                      ref.invalidate(agencyInvitationCodeProvider),
                  icon: const Icon(Icons.refresh),
                  label: const Text('Réessayer'),
                ),
              ],
            ),
          ),
        ),
        data: (data) => _CodeContent(
          data: data,
          regenerating: _regenerating,
          onRegenerate: _regenerate,
        ),
      ),
    );
  }
}

class _CodeContent extends StatelessWidget {
  const _CodeContent({
    required this.data,
    required this.regenerating,
    required this.onRegenerate,
  });

  final AgencyInvitationCode data;
  final bool regenerating;
  final VoidCallback onRegenerate;

  void _copy(BuildContext context) {
    final code = data.code;
    if (code == null || code.isEmpty) return;
    Clipboard.setData(ClipboardData(text: code));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Code copié dans le presse-papiers.'),
        backgroundColor: AppTheme.successColor,
      ),
    );
  }

  Future<void> _share() async {
    final code = data.code;
    if (code == null || code.isEmpty) return;
    await SharePlus.instance.share(
      ShareParams(
        text: 'Rejoignez ${data.agencyName} sur LeBonPlan avec le code : $code',
        subject: 'Rejoindre ${data.agencyName}',
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final hasCode = (data.code ?? '').isNotEmpty;
    return RefreshIndicator(
      onRefresh: () async {},
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [AppTheme.primaryColor, AppTheme.primaryDark],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Code de l\'agence',
                  style: TextStyle(color: Colors.white70, fontSize: 12),
                ),
                const SizedBox(height: 6),
                Text(
                  data.agencyName,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                if (hasCode)
                  GestureDetector(
                    onTap: () => _copy(context),
                    child: Container(
                      padding:
                          const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.18),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              data.code!,
                              style: const TextStyle(
                                color: Colors.white,
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.w700,
                                fontSize: 18,
                                letterSpacing: 2,
                              ),
                            ),
                          ),
                          const Icon(Icons.copy, color: Colors.white, size: 20),
                        ],
                      ),
                    ),
                  )
                else
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Text(
                      'Aucun code actif. Régénérez pour en créer un nouveau.',
                      style: TextStyle(color: Colors.white, height: 1.4),
                    ),
                  ),
                if (data.expiresAt != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Valide jusqu\'au ${_formatDate(data.expiresAt!)}',
                    style:
                        const TextStyle(color: Colors.white70, fontSize: 12),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: hasCode ? () => _copy(context) : null,
                  icon: const Icon(Icons.copy_outlined),
                  label: const Text('Copier'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppTheme.textLight,
                    side: BorderSide(
                      color: AppTheme.dividerDark.withValues(alpha: 0.6),
                    ),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: hasCode ? _share : null,
                  icon: const Icon(Icons.share_outlined),
                  label: const Text('Partager'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primaryColor,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: TextButton.icon(
              onPressed: regenerating ? null : onRegenerate,
              icon: regenerating
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                          strokeWidth: 2, color: AppTheme.warningColor),
                    )
                  : const Icon(Icons.refresh),
              label: Text(
                  regenerating ? 'Régénération…' : 'Régénérer un nouveau code'),
              style: TextButton.styleFrom(
                foregroundColor: AppTheme.warningColor,
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ),
          const SizedBox(height: 24),
          _HowItWorks(),
        ],
      ),
    );
  }

  String _formatDate(DateTime d) =>
      '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';
}

class _HowItWorks extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surfaceDark,
        borderRadius: BorderRadius.circular(14),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.info_outline, color: AppTheme.primaryLight, size: 18),
              SizedBox(width: 8),
              Text(
                'Comment ça marche ?',
                style: TextStyle(
                    fontWeight: FontWeight.w700, color: AppTheme.textLight),
              ),
            ],
          ),
          SizedBox(height: 8),
          Text(
            '1. Partagez ce code avec un transporteur ou un point relais.\n'
            '2. La personne entre le code dans son application LeBonPlan.\n'
            '3. Vous recevez sa demande dans la boîte "Demandes reçues".\n'
            '4. Vous pouvez l\'approuver ou la rejeter.',
            style: TextStyle(color: AppTheme.textLightSecondary, height: 1.5),
          ),
        ],
      ),
    );
  }
}
