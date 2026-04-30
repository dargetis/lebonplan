import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/models/kyc_document.dart';
import '../../../app/providers/kyc_provider.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

/// Banner shown on Home as long as the current actor's KYC is not approved.
///
/// Three flavours :
/// - Empty / pending → orange, CTA "Compléter mon dossier".
/// - Rejected → red, CTA "Recharger les documents".
/// - Approved or no actor → returns SizedBox.shrink (banner hidden).
class KycBanner extends ConsumerWidget {
  const KycBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final show = ref.watch(showKycBannerProvider);
    if (!show) return const SizedBox.shrink();

    final snapshot = ref.watch(myKycStatusProvider).valueOrNull;
    if (snapshot == null) return const SizedBox.shrink();

    final isRejected = ref.watch(hasRejectedKycProvider);
    final missing = snapshot.missingDocumentTypes.length;
    final total = snapshot.requiredDocumentTypes.length;

    final color = isRejected ? AppTheme.errorColor : AppTheme.warningColor;
    final icon = isRejected ? Icons.cancel_outlined : Icons.shield_outlined;
    final title = isRejected
        ? 'Documents rejetés'
        : (snapshot.isEmpty
            ? 'Activez votre compte'
            : 'Vérification en cours');
    final message = isRejected
        ? 'Au moins un de vos documents a été refusé. Rechargez-le pour activer votre compte.'
        : (snapshot.isEmpty
            ? _emptySubtitle(snapshot.actor, total)
            : 'Documents reçus : ${total - missing}/$total. '
                'Votre activation sera effective dès la validation.');
    final cta = isRejected
        ? 'Recharger mes documents'
        : (snapshot.isEmpty
            ? 'Compléter mon dossier'
            : 'Voir l\'avancement');

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: color, size: 18),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: color,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      message,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppTheme.textLight,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => context.push(
                AppRoutes.kycSetup,
                extra: const {'fromBanner': true},
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: color,
                foregroundColor: AppTheme.secondaryColor,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
                textStyle: const TextStyle(
                  fontWeight: FontWeight.w700,
                ),
              ),
              child: Text(cta),
            ),
          ),
        ],
      ),
    );
  }

  String _emptySubtitle(KycActorType actor, int total) => switch (actor) {
        KycActorType.transporter =>
          'Chargez vos $total documents (identité, permis, véhicule, contrat) pour scanner et accepter des livraisons.',
        KycActorType.relayPoint =>
          'Chargez vos $total documents (identité, boutique, contrat) pour recevoir des colis.',
        KycActorType.agency =>
          'Chargez vos $total documents pour activer votre agence et son réseau.',
      };
}
