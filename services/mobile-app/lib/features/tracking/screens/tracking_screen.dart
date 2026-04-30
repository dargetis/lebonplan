import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/api_error_handler.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/logistics_statuses.dart';
import '../../../app/models/tracking.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';
import '../../../app/widgets/app_drawer.dart';

class TrackingScreen extends ConsumerStatefulWidget {
  const TrackingScreen({super.key, this.initialCode});

  final String? initialCode;

  @override
  ConsumerState<TrackingScreen> createState() => _TrackingScreenState();
}

class _TrackingScreenState extends ConsumerState<TrackingScreen> {
  final _codeController = TextEditingController();
  bool _isLoading = false;
  TrackingResponse? _tracking;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.initialCode != null) {
      _codeController.text = widget.initialCode!;
      _search();
    }
  }

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    final code = _codeController.text.trim();
    if (code.isEmpty) return;

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final repository = ref.read(logisticsRepositoryProvider);
      final tracking = await repository.getTracking(code);
      setState(() {
        _tracking = tracking;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = ApiErrorHandler.extract(
          e,
          overrides: const {
            404: 'Colis non trouvé ou code invalide.',
          },
          fallback: 'Erreur lors du suivi. Réessayez.',
        );
        _tracking = null;
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Suivi de colis'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (Navigator.canPop(context)) {
              Navigator.pop(context);
            } else {
              context.go(AppRoutes.home);
            }
          },
        ),
      ),
      drawer: const AppDrawer(),
      body: Column(
        children: [
          // Search bar
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _codeController,
                    style: const TextStyle(color: AppTheme.textLight),
                    decoration: const InputDecoration(
                      hintText: 'Entrez le code de suivi',
                      prefixIcon: Icon(Icons.search),
                    ),
                    textInputAction: TextInputAction.search,
                    onSubmitted: (_) => _search(),
                  ),
                ),
                const SizedBox(width: 12),
                ElevatedButton(
                  onPressed: _isLoading ? null : _search,
                  child: _isLoading
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Text('Rechercher'),
                ),
              ],
            ),
          ),
          // Results
          Expanded(
            child: _error != null
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.search_off, size: 64, color: AppTheme.textLightSecondary),
                        const SizedBox(height: 16),
                        Text(
                          _error!,
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                color: AppTheme.textLightSecondary,
                              ),
                        ),
                      ],
                    ),
                  )
                : _tracking == null
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(Icons.local_shipping_outlined,
                                size: 64, color: AppTheme.textLightSecondary),
                            const SizedBox(height: 16),
                            Text(
                              'Entrez un code de suivi',
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                    color: AppTheme.textLightSecondary,
                                  ),
                            ),
                          ],
                        ),
                      )
                    : _TrackingDetails(tracking: _tracking!),
          ),
        ],
      ),
    );
  }
}

class _TrackingDetails extends StatelessWidget {
  const _TrackingDetails({required this.tracking});

  final TrackingResponse tracking;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Status card
          Card(
            color: _getStatusColor(tracking.currentStatus).withValues(alpha: 0.15),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Icon(
                    _getStatusIcon(tracking.currentStatus),
                    color: _getStatusColor(tracking.currentStatus),
                    size: 48,
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          tracking.trackingCode,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.bold,
                                color: AppTheme.textLight,
                              ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _getStatusLabel(tracking.currentStatus),
                          style: TextStyle(
                            color: _getStatusColor(tracking.currentStatus),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (tracking.currentLocation != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            tracking.currentLocation!,
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: AppTheme.textLightSecondary,
                                ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          // Timeline
          Text(
            'Historique',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: AppTheme.textLight,
                ),
          ),
          const SizedBox(height: 16),
          ...tracking.events.asMap().entries.map((entry) {
            final index = entry.key;
            final event = entry.value;
            final isLast = index == tracking.events.length - 1;
            return _TimelineItem(
              event: event,
              isLast: isLast,
              isFirst: index == 0,
            );
          }),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case TrackingStatus.created:
        return AppTheme.textLightSecondary;
      case TrackingStatus.deposited:
      case TrackingStatus.sellerHandoffCompleted:
      case TrackingStatus.relayPointReceived:
        return AppTheme.infoColor;
      case TrackingStatus.inTransit:
      case TrackingStatus.sellerHandoffInProgress:
      case TrackingStatus.relayPointHandedToTransporter:
      case TrackingStatus.buyerPickupInProgress:
        return AppTheme.warningColor;
      case TrackingStatus.relayPointReadyForPickup:
      case TrackingStatus.delivered:
      case TrackingStatus.buyerPickupCompleted:
        return AppTheme.successColor;
      case TrackingStatus.returned:
      case TrackingStatus.exception:
        return AppTheme.errorColor;
      default:
        return AppTheme.textLightSecondary;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case TrackingStatus.created:
        return Icons.inventory_2_outlined;
      case TrackingStatus.deposited:
      case TrackingStatus.relayPointReceived:
        return Icons.store;
      case TrackingStatus.sellerHandoffInProgress:
      case TrackingStatus.sellerHandoffCompleted:
        return Icons.qr_code_scanner;
      case TrackingStatus.inTransit:
      case TrackingStatus.relayPointHandedToTransporter:
        return Icons.local_shipping;
      case TrackingStatus.relayPointReadyForPickup:
        return Icons.inventory;
      case TrackingStatus.delivered:
      case TrackingStatus.buyerPickupCompleted:
        return Icons.check_circle;
      case TrackingStatus.buyerPickupInProgress:
        return Icons.person_pin_circle;
      case TrackingStatus.returned:
        return Icons.replay;
      case TrackingStatus.exception:
        return Icons.error_outline;
      default:
        return Icons.help_outline;
    }
  }

  String _getStatusLabel(String status) {
    switch (status) {
      case TrackingStatus.created:
        return 'Créé';
      case TrackingStatus.deposited:
        return 'Déposé';
      case TrackingStatus.sellerHandoffInProgress:
        return 'Remise vendeur en cours';
      case TrackingStatus.sellerHandoffCompleted:
        return 'Remise vendeur effectuée';
      case TrackingStatus.inTransit:
        return 'En transit';
      case TrackingStatus.relayPointReceived:
        return 'Reçu au point relais';
      case TrackingStatus.relayPointReadyForPickup:
        return 'Disponible au retrait';
      case TrackingStatus.relayPointHandedToTransporter:
        return 'Remis au transporteur';
      case TrackingStatus.buyerPickupInProgress:
        return 'Retrait acheteur en cours';
      case TrackingStatus.buyerPickupCompleted:
      case TrackingStatus.delivered:
        return 'Livré';
      case TrackingStatus.returned:
        return 'Retourné';
      case TrackingStatus.exception:
        return 'Incident logistique';
      default:
        return status;
    }
  }
}

class _TimelineItem extends StatelessWidget {
  const _TimelineItem({
    required this.event,
    required this.isLast,
    required this.isFirst,
  });

  final TrackingEvent event;
  final bool isLast;
  final bool isFirst;

  @override
  Widget build(BuildContext context) {
    final status = event.status.trim();
    final isFailed = isFailedTrackingStatus(status);
    final color = isFailed
        ? AppTheme.errorColor
        : isCompletedTrackingStatus(status)
            ? AppTheme.successColor
            : isFirst
                ? AppTheme.infoColor
                : AppTheme.textLightSecondary;
    final icon = isFailed
        ? Icons.error_outline
        : isCompletedTrackingStatus(status)
            ? Icons.check
            : Icons.circle;

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Column(
          children: [
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: Colors.white, size: 14),
            ),
            if (!isLast)
              Container(
                width: 2,
                height: 70,
                color: color.withValues(alpha: 0.4),
              ),
          ],
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  humanizeTrackingStep(event.step),
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: AppTheme.textLight,
                      ),
                ),
                const SizedBox(height: 4),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    status,
                    style: TextStyle(
                      color: color,
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                if (event.location != null && event.location!.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.place,
                          size: 14, color: AppTheme.textLightSecondary),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          event.location!,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                color: AppTheme.textLight,
                              ),
                        ),
                      ),
                    ],
                  ),
                ],
                if (event.scannerRole != null && event.scannerRole!.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      const Icon(Icons.person_outline,
                          size: 14, color: AppTheme.textLightSecondary),
                      const SizedBox(width: 4),
                      Text(
                        event.scannerRole!.toLowerCase(),
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: AppTheme.textLightSecondary,
                            ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.access_time,
                        size: 14, color: AppTheme.textLightSecondary),
                    const SizedBox(width: 4),
                    Text(
                      _formatDateTime(event.timestamp),
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.textLightSecondary,
                          ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  String _formatDateTime(DateTime dt) {
    return '${dt.day}/${dt.month}/${dt.year} à ${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
  }
}
