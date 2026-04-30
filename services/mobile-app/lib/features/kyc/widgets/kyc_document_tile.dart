import 'package:flutter/material.dart';

import '../../../app/models/kyc_document.dart';
import '../../../app/theme/app_theme.dart';

/// Visual tile representing a single required KYC document.
///
/// Renders three distinct states:
/// - Missing → primary CTA "Ajouter".
/// - Pending review → grey with "En cours de validation" message.
/// - Rejected → red banner with rejection reason + "Remplacer" CTA.
/// - Approved → green check + read-only.
class KycDocumentTile extends StatelessWidget {
  const KycDocumentTile({
    super.key,
    required this.documentType,
    required this.uploaded,
    required this.uploading,
    required this.onUpload,
    this.onDownloadContract,
    this.uploadProgress,
  });

  /// Backend enum value (e.g. `IDENTITY_FRONT`).
  final String documentType;

  /// Latest uploaded version of this document, if any.
  final KycDocument? uploaded;

  /// Whether an upload is currently in progress for this tile.
  final bool uploading;

  /// Triggered when the user taps the upload CTA.
  final VoidCallback onUpload;

  /// Optional callback for the contract template download — only used for
  /// `SIGNED_CONTRACT` tiles.
  final VoidCallback? onDownloadContract;

  /// Progress between 0 and 1 (null = indeterminate).
  final double? uploadProgress;

  @override
  Widget build(BuildContext context) {
    final label = kycDocumentTypeLabel(documentType);
    final hint = kycDocumentTypeHint(documentType);
    final isContract = documentType == KycDocumentType.signedContract;

    final state = _resolveState();
    final color = state.color;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withValues(alpha: 0.4), width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(state.icon, color: color, size: 18),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.textLight,
                      ),
                    ),
                    if (hint.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        hint,
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppTheme.textLightSecondary,
                          height: 1.3,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          _StatusLine(state: state),
          if (uploaded?.isRejected == true &&
              (uploaded?.rejectionReason?.isNotEmpty ?? false)) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppTheme.errorColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.info_outline,
                      color: AppTheme.errorColor, size: 16),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Motif: ${uploaded!.rejectionReason!}',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppTheme.errorColor,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 12),
          if (uploading)
            _UploadingIndicator(progress: uploadProgress)
          else
            Row(
              children: [
                if (isContract && onDownloadContract != null)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: OutlinedButton.icon(
                      onPressed: onDownloadContract,
                      icon: const Icon(Icons.download_outlined, size: 16),
                      label: const Text('Modèle'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppTheme.textLight,
                        side: BorderSide(
                          color: AppTheme.dividerDark.withValues(alpha: 0.6),
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 8,
                        ),
                      ),
                    ),
                  ),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: state.allowsUpload ? onUpload : null,
                    icon: Icon(state.ctaIcon, size: 16),
                    label: Text(state.ctaLabel),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: state.ctaColor,
                      foregroundColor: state.ctaForeground,
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }

  _TileState _resolveState() {
    final doc = uploaded;
    if (doc == null) {
      return _TileState(
        color: AppTheme.warningColor,
        icon: Icons.cloud_upload_outlined,
        statusLabel: 'Document à charger',
        ctaIcon: Icons.add_a_photo_outlined,
        ctaLabel: 'Ajouter',
        ctaColor: AppTheme.primaryColor,
        ctaForeground: Colors.white,
        allowsUpload: true,
      );
    }
    if (doc.isApproved) {
      return _TileState(
        color: AppTheme.successColor,
        icon: Icons.verified_outlined,
        statusLabel: 'Validé',
        ctaIcon: Icons.refresh,
        ctaLabel: 'Remplacer',
        ctaColor: Colors.transparent,
        ctaForeground: AppTheme.textLightSecondary,
        allowsUpload: false,
      );
    }
    if (doc.isRejected) {
      return _TileState(
        color: AppTheme.errorColor,
        icon: Icons.cancel_outlined,
        statusLabel: 'Rejeté — à recharger',
        ctaIcon: Icons.replay_outlined,
        ctaLabel: 'Recharger',
        ctaColor: AppTheme.errorColor,
        ctaForeground: Colors.white,
        allowsUpload: true,
      );
    }
    return _TileState(
      color: AppTheme.warningColor,
      icon: Icons.hourglass_empty_outlined,
      statusLabel: 'En cours de validation',
      ctaIcon: Icons.refresh,
      ctaLabel: 'Remplacer',
      ctaColor: AppTheme.cardDark,
      ctaForeground: AppTheme.textLight,
      allowsUpload: true,
    );
  }
}

class _StatusLine extends StatelessWidget {
  const _StatusLine({required this.state});

  final _TileState state;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: state.color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        state.statusLabel,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: state.color,
        ),
      ),
    );
  }
}

class _UploadingIndicator extends StatelessWidget {
  const _UploadingIndicator({this.progress});

  final double? progress;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Téléversement en cours…',
          style: TextStyle(
            fontSize: 12,
            color: AppTheme.textLightSecondary,
          ),
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: LinearProgressIndicator(
            value: progress,
            minHeight: 6,
            backgroundColor: AppTheme.dividerDark.withValues(alpha: 0.4),
            valueColor: const AlwaysStoppedAnimation<Color>(
              AppTheme.primaryColor,
            ),
          ),
        ),
      ],
    );
  }
}

class _TileState {
  const _TileState({
    required this.color,
    required this.icon,
    required this.statusLabel,
    required this.ctaIcon,
    required this.ctaLabel,
    required this.ctaColor,
    required this.ctaForeground,
    required this.allowsUpload,
  });

  final Color color;
  final IconData icon;
  final String statusLabel;
  final IconData ctaIcon;
  final String ctaLabel;
  final Color ctaColor;
  final Color ctaForeground;
  final bool allowsUpload;
}
