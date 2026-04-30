import 'package:flutter/material.dart';
import '../models/logistics_statuses.dart';
import '../theme/app_theme.dart';

/// Compact badge that maps a `DeliveryStepStatus` to a French label,
/// color and icon. Reused in `my_deliveries_screen` and
/// `my_relay_point_screen` so the rendering stays consistent.
class DeliveryStepStatusBadge extends StatelessWidget {
  const DeliveryStepStatusBadge({super.key, required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final (color, label, icon) = switch (status) {
      DeliveryStepStatus.pending => (
          AppTheme.textLightSecondary,
          'En attente',
          Icons.hourglass_empty,
        ),
      DeliveryStepStatus.active ||
      DeliveryStepStatus.inProgress => (
          AppTheme.infoColor,
          'En cours',
          Icons.local_shipping,
        ),
      DeliveryStepStatus.completed => (
          AppTheme.successColor,
          'Terminé',
          Icons.check_circle,
        ),
      DeliveryStepStatus.failed => (
          AppTheme.errorColor,
          'Échoué',
          Icons.error_outline,
        ),
      DeliveryStepStatus.skipped => (
          AppTheme.warningColor,
          'Ignoré',
          Icons.skip_next,
        ),
      DeliveryStepStatus.cancelled => (
          AppTheme.errorColor,
          'Annulé',
          Icons.cancel,
        ),
      _ => (AppTheme.textLightSecondary, status, Icons.help_outline),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 14),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              color: color,
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}
