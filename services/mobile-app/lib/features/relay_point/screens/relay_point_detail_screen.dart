import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/relay_point.dart';
import '../../../app/models/logistics_statuses.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/kyc_status_badge.dart';

/// Provider that fetches a relay point by its ID.
final relayPointDetailProvider =
    FutureProvider.autoDispose.family<RelayPoint, String>((ref, id) async {
  final repo = ref.watch(logisticsRepositoryProvider);
  return repo.getRelayPointById(id);
});

/// Standalone detail screen — can be reached from search results or any context
/// that passes a relay point ID.
class RelayPointDetailScreen extends ConsumerWidget {
  const RelayPointDetailScreen({super.key, required this.relayPointId});

  final String relayPointId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(relayPointDetailProvider(relayPointId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Point relais'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.canPop(context)
              ? Navigator.pop(context)
              : context.go(AppRoutes.searchRelayPoints),
        ),
      ),
      body: async.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.error_outline,
                    color: AppTheme.errorColor, size: 48),
                const SizedBox(height: 12),
                Text(
                  ApiErrorHandler.extract(e,
                      fallback: 'Impossible de charger ce point relais.',
                      overrides: const {404: 'Point relais introuvable.'}),
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: AppTheme.textLight),
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: () =>
                      ref.invalidate(relayPointDetailProvider(relayPointId)),
                  icon: const Icon(Icons.refresh),
                  label: const Text('Réessayer'),
                ),
              ],
            ),
          ),
        ),
        data: (rp) => _RelayPointDetailBody(relayPoint: rp),
      ),
    );
  }
}

class _RelayPointDetailBody extends StatelessWidget {
  const _RelayPointDetailBody({required this.relayPoint});
  final RelayPoint relayPoint;

  @override
  Widget build(BuildContext context) {
    final rp = relayPoint;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Header card
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [AppTheme.successColor, Color(0xFF3D9B00)],
            ),
            borderRadius: BorderRadius.circular(18),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.store, color: Colors.white, size: 24),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          rp.name,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        if (rp.city != null)
                          Text(
                            rp.city!,
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 14,
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                children: [
                  _StatusBadge(status: rp.status),
                  if (rp.kycStatus != null)
                    KycStatusBadge(status: rp.kycStatus, compact: true),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Address
        _InfoSection(
          icon: Icons.location_on_outlined,
          title: 'Adresse',
          content: rp.city != null ? '${rp.address}, ${rp.city}' : rp.address,
        ),

        // Capacities
        _InfoSection(
          icon: Icons.inventory_2_outlined,
          title: 'Capacités',
          child: Wrap(
            spacing: 12,
            runSpacing: 8,
            children: [
              _CapacityChip(
                icon: Icons.scale,
                label: '${(rp.capacityWeightGrams / 1000).toStringAsFixed(1)} kg',
              ),
              _CapacityChip(
                icon: Icons.height,
                label: '${rp.capacityHeightCm} cm H',
              ),
              _CapacityChip(
                icon: Icons.width_normal,
                label: '${rp.capacityWidthCm} cm L',
              ),
            ],
          ),
        ),

        // Contact
        if (rp.contactPerson != null ||
            rp.contactPhone != null ||
            rp.contactEmail != null)
          _InfoSection(
            icon: Icons.contact_phone_outlined,
            title: 'Contact',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (rp.contactPerson != null)
                  _ContactRow(Icons.person_outline, rp.contactPerson!),
                if (rp.contactPhone != null)
                  _ContactRow(Icons.phone_outlined, rp.contactPhone!),
                if (rp.contactEmail != null)
                  _ContactRow(Icons.email_outlined, rp.contactEmail!),
              ],
            ),
          ),

        // Opening hours
        if (rp.openingHours != null)
          _InfoSection(
            icon: Icons.access_time_outlined,
            title: 'Horaires',
            content: rp.openingHours!,
          ),

        // Special instructions
        if (rp.specialInstructions != null)
          _InfoSection(
            icon: Icons.info_outline,
            title: 'Instructions spéciales',
            content: rp.specialInstructions!,
          ),

        // GPS
        if (rp.latitude != null && rp.longitude != null)
          _InfoSection(
            icon: Icons.gps_fixed,
            title: 'Coordonnées GPS',
            content:
                '${rp.latitude!.toStringAsFixed(6)}, ${rp.longitude!.toStringAsFixed(6)}',
          ),

        const SizedBox(height: 8),
      ],
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.status});
  final String status;

  @override
  Widget build(BuildContext context) {
    final (color, label) = switch (status) {
      RelayPointStatus.active => (Colors.white, 'Actif'),
      RelayPointStatus.inactive => (Colors.white54, 'Inactif'),
      RelayPointStatus.maintenance => (const Color(0xFFFBBF24), 'Maintenance'),
      RelayPointStatus.full => (const Color(0xFFEF4444), 'Capacité pleine'),
      _ => (Colors.white, status),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.2),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class _InfoSection extends StatelessWidget {
  const _InfoSection({
    required this.icon,
    required this.title,
    this.content,
    this.child,
  });

  final IconData icon;
  final String title;
  final String? content;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: AppTheme.primaryLight, size: 18),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  color: AppTheme.primaryLight,
                  fontWeight: FontWeight.w700,
                  fontSize: 13,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (content != null)
            Text(
              content!,
              style: const TextStyle(
                color: AppTheme.textLight,
                height: 1.4,
              ),
            ),
          if (child != null) child!,
        ],
      ),
    );
  }
}

class _CapacityChip extends StatelessWidget {
  const _CapacityChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, color: AppTheme.textLightSecondary, size: 14),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(color: AppTheme.textLight, fontSize: 14),
        ),
      ],
    );
  }
}

class _ContactRow extends StatelessWidget {
  const _ContactRow(this.icon, this.text);
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        children: [
          Icon(icon, color: AppTheme.textLightSecondary, size: 16),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(color: AppTheme.textLight),
            ),
          ),
        ],
      ),
    );
  }
}
