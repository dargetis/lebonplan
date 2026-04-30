import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/models/kyc_document.dart';
import '../../../app/models/logistics_statuses.dart';
import '../../../app/providers/kyc_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

/// Helper that gates an action behind a KYC validation check.
///
/// Returns `true` when the user is allowed to proceed (KYC approved or
/// exempt, or no actor at all = no gate). Returns `false` otherwise and
/// shows a blocking dialog explaining why.
class KycGate {
  const KycGate._();

  /// Call before triggering a sensitive action like scanning a package or
  /// claiming a transport task.
  ///
  /// ```dart
  /// if (!await KycGate.ensure(context, ref)) return;
  /// ```
  static Future<bool> ensure(BuildContext context, WidgetRef ref) async {
    final actorRef = ref.read(myKycActorProvider);
    if (actorRef == null) return true;

    final snapshot = await ref.read(myKycStatusProvider.future);
    if (snapshot == null) return true;

    if (snapshot.isApproved) return true;

    if (!context.mounted) return false;
    return _showBlockingDialog(context, snapshot);
  }

  static Future<bool> _showBlockingDialog(
    BuildContext context,
    KycStatusSnapshot snapshot,
  ) async {
    final isRejected = snapshot.isRejected ||
        snapshot.documents.any((d) => d.isRejected);

    final result = await showDialog<bool>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        title: Row(
          children: [
            Icon(
              isRejected ? Icons.cancel_outlined : Icons.lock_outline,
              color: isRejected ? AppTheme.errorColor : AppTheme.warningColor,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                isRejected ? 'KYC rejeté' : 'Action bloquée',
                style: const TextStyle(color: AppTheme.textLight),
              ),
            ),
          ],
        ),
        content: Text(
          _messageFor(snapshot, isRejected),
          style: const TextStyle(color: AppTheme.textLightSecondary, height: 1.4),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogCtx, false),
            child: const Text('Fermer'),
          ),
          ElevatedButton.icon(
            onPressed: () => Navigator.pop(dialogCtx, true),
            icon: const Icon(Icons.verified_user_outlined, size: 18),
            label: const Text('Compléter le KYC'),
          ),
        ],
      ),
    );

    if (result == true && context.mounted) {
      context.push(
        AppRoutes.kycSetup,
        extra: const {'fromBanner': true},
      );
    }
    return false;
  }

  static String _messageFor(KycStatusSnapshot snapshot, bool isRejected) {
    if (isRejected) {
      return 'Au moins un document de votre dossier KYC a été refusé. '
          'Rechargez le(s) document(s) en rouge pour réactiver votre compte et accéder à cette fonctionnalité.';
    }
    if (snapshot.kycStatus == LogisticsKycStatus.pending) {
      return 'Votre dossier KYC est en cours de validation par nos équipes. '
          'Vous pourrez utiliser cette fonctionnalité dès qu\'il sera approuvé.';
    }
    if (snapshot.isEmpty) {
      return 'Pour des raisons de sécurité et de conformité, vous devez '
          'finaliser votre vérification d\'identité (KYC) avant d\'utiliser cette fonctionnalité.';
    }
    return 'Cette fonctionnalité sera débloquée une fois votre dossier KYC validé. '
        'Continuez à compléter ou patientez la validation.';
  }
}
