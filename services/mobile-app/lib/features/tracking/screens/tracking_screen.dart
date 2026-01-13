import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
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
        _error = 'Colis non trouvé ou code invalide';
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
      case 'CREATED':
        return AppTheme.textLightSecondary;
      case 'DEPOSITED':
        return AppTheme.infoColor;
      case 'IN_TRANSIT':
        return AppTheme.warningColor;
      case 'DELIVERED':
        return AppTheme.successColor;
      case 'RETURNED':
        return AppTheme.errorColor;
      default:
        return AppTheme.textLightSecondary;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'CREATED':
        return Icons.inventory_2_outlined;
      case 'DEPOSITED':
        return Icons.store;
      case 'IN_TRANSIT':
        return Icons.local_shipping;
      case 'DELIVERED':
        return Icons.check_circle;
      case 'RETURNED':
        return Icons.replay;
      default:
        return Icons.help_outline;
    }
  }

  String _getStatusLabel(String status) {
    switch (status) {
      case 'CREATED':
        return 'Créé';
      case 'DEPOSITED':
        return 'Déposé';
      case 'IN_TRANSIT':
        return 'En transit';
      case 'DELIVERED':
        return 'Livré';
      case 'RETURNED':
        return 'Retourné';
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
    final isCompleted = event.status == 'completed';

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Column(
          children: [
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: isCompleted ? AppTheme.successColor : AppTheme.textLightSecondary,
                shape: BoxShape.circle,
              ),
              child: Icon(
                isCompleted ? Icons.check : Icons.circle,
                color: Colors.white,
                size: 14,
              ),
            ),
            if (!isLast)
              Container(
                width: 2,
                height: 60,
                color: isCompleted ? AppTheme.successColor : AppTheme.textLightSecondary.withValues(alpha: 0.3),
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
                  'Étape ${event.step}',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: AppTheme.textLight,
                      ),
                ),
                const SizedBox(height: 4),
                if (event.location != null)
                  Text(
                    event.location!,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: AppTheme.textLight,
                        ),
                  ),
                const SizedBox(height: 4),
                Text(
                  _formatDateTime(event.timestamp),
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppTheme.textLightSecondary,
                      ),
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
