import 'package:flutter/material.dart';
import '../models/logistics_statuses.dart';
import '../theme/app_theme.dart';

/// Compact KYC status badge used across agency / profile screens.
///
/// Maps the API enum (`pending` / `approved` / `rejected` / `exempt`) to a
/// French label, an icon and a color. Returns an empty widget when the
/// status is null or unknown.
class KycStatusBadge extends StatelessWidget {
  const KycStatusBadge({super.key, required this.status, this.compact = false});

  final String? status;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final s = status?.trim().toLowerCase();
    if (s == null || s.isEmpty) return const SizedBox.shrink();

    final (color, label, icon) = switch (s) {
      LogisticsKycStatus.pending => (
          AppTheme.warningColor,
          'KYC en attente',
          Icons.hourglass_empty,
        ),
      LogisticsKycStatus.approved => (
          AppTheme.successColor,
          'KYC validé',
          Icons.verified,
        ),
      LogisticsKycStatus.rejected => (
          AppTheme.errorColor,
          'KYC rejeté',
          Icons.cancel,
        ),
      LogisticsKycStatus.exempt => (
          AppTheme.infoColor,
          'KYC exempté',
          Icons.workspace_premium,
        ),
      _ => (AppTheme.textLightSecondary, s, Icons.help_outline),
    };

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 8 : 10,
        vertical: compact ? 2 : 4,
      ),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(compact ? 8 : 12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: compact ? 12 : 14),
          SizedBox(width: compact ? 4 : 6),
          Text(
            label,
            style: TextStyle(
              color: color,
              fontSize: compact ? 11 : 12,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}
