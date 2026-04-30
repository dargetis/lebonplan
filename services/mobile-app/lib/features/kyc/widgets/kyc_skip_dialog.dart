import 'package:flutter/material.dart';

import '../../../app/models/kyc_document.dart';
import '../../../app/theme/app_theme.dart';

/// Dialog displayed when the user taps "Plus tard" on the KYC setup screen.
///
/// The goal is purely pedagogical : we explicitly list the actions the user
/// will NOT be able to perform until KYC is approved, so they can make an
/// informed choice before skipping.
class KycSkipDialog extends StatelessWidget {
  const KycSkipDialog({super.key, required this.actor});

  final KycActorType actor;

  /// Returns `true` if the user confirmed the skip.
  static Future<bool> show(BuildContext context, KycActorType actor) async {
    final result = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => KycSkipDialog(actor: actor),
    );
    return result == true;
  }

  @override
  Widget build(BuildContext context) {
    final blocked = _blockedActions(actor);
    final risks = _risks(actor);

    return Dialog(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
      ),
      backgroundColor: AppTheme.surfaceDark,
      insetPadding:
          const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 480),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppTheme.warningColor.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.warning_amber_rounded,
                      color: AppTheme.warningColor,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Text(
                      'Compte limité sans KYC',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.textLight,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Text(
                'Tant que votre dossier KYC n\'est pas validé, '
                'vous ne pourrez pas :',
                style: TextStyle(
                  fontSize: 14,
                  color: AppTheme.textLightSecondary,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 12),
              Flexible(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ...blocked.map(
                        (action) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(
                                Icons.block,
                                size: 16,
                                color: AppTheme.errorColor,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  action,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    color: AppTheme.textLight,
                                    height: 1.4,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      if (risks.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color:
                                AppTheme.warningColor.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: AppTheme.warningColor
                                  .withValues(alpha: 0.3),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Icon(
                                    Icons.shield_outlined,
                                    size: 16,
                                    color: AppTheme.warningColor,
                                  ),
                                  const SizedBox(width: 6),
                                  const Text(
                                    'Risques associés',
                                    style: TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                      color: AppTheme.warningColor,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              ...risks.map(
                                (r) => Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text(
                                    '• $r',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: AppTheme.textLightSecondary,
                                      height: 1.4,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: TextButton(
                      onPressed: () => Navigator.of(context).pop(false),
                      style: TextButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        foregroundColor: AppTheme.primaryLight,
                      ),
                      child: const Text(
                        'Continuer le KYC',
                        style: TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => Navigator.of(context).pop(true),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.warningColor,
                        foregroundColor: AppTheme.secondaryColor,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: const Text(
                        'Plus tard',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  static List<String> _blockedActions(KycActorType actor) {
    return switch (actor) {
      KycActorType.transporter => const [
          'Scanner un colis pour valider une étape de livraison',
          'Réclamer une nouvelle tâche de transport',
          'Voir les colis qui vous sont confiés',
          'Démarrer ou terminer une livraison',
        ],
      KycActorType.relayPoint => const [
          'Réceptionner ou remettre des colis',
          'Apparaître dans la recherche acheteurs / vendeurs',
          'Recevoir des affectations de transporteurs',
          'Scanner les colis arrivant dans votre point relais',
        ],
      KycActorType.agency => const [
          'Activer votre agence et son réseau',
          'Approuver les transporteurs et points relais rattachés',
          'Affecter des transporteurs aux livraisons',
          'Régénérer le code d\'invitation public',
        ],
    };
  }

  static List<String> _risks(KycActorType actor) {
    return switch (actor) {
      KycActorType.transporter => const [
          'Sans pièce d\'identité validée, vos paiements peuvent être suspendus.',
          'Sans contrat signé, vous n\'êtes pas couvert juridiquement.',
        ],
      KycActorType.relayPoint => const [
          'Sans façade vérifiée, votre point relais ne sera pas visible publiquement.',
          'Sans contrat signé, vous n\'êtes pas couvert juridiquement.',
        ],
      KycActorType.agency => const [
          'Sans dossier KYC, votre agence reste inactive.',
          'Sans contrat signé, l\'agence ne peut pas opérer commercialement.',
        ],
    };
  }
}
