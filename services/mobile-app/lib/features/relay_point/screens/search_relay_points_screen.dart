import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';

class SearchRelayPointsScreen extends ConsumerStatefulWidget {
  const SearchRelayPointsScreen({super.key});

  @override
  ConsumerState<SearchRelayPointsScreen> createState() => _SearchRelayPointsScreenState();
}

class _SearchRelayPointsScreenState extends ConsumerState<SearchRelayPointsScreen> {
  final _cityCtl = TextEditingController();
  final _addressCtl = TextEditingController();
  List<RelayPoint>? _results;
  bool _isLoading = false;
  bool _showAdvanced = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadActive();
  }

  @override
  void dispose() {
    _cityCtl.dispose();
    _addressCtl.dispose();
    super.dispose();
  }

  Future<void> _loadActive() async {
    setState(() { _isLoading = true; _error = null; });
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final list = await repo.getActiveRelayPoints();
      if (mounted) setState(() { _results = list; _isLoading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = 'Impossible de charger les points relais.'; _isLoading = false; });
    }
  }

  Future<void> _search() async {
    FocusScope.of(context).unfocus();
    final city = _cityCtl.text.trim();
    final address = _addressCtl.text.trim();

    if (city.isEmpty && address.isEmpty) {
      _loadActive();
      return;
    }

    setState(() { _isLoading = true; _error = null; });
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final list = await repo.searchRelayPoints(
        city: city.isNotEmpty ? city : null,
        address: address.isNotEmpty ? address : null,
      );
      if (mounted) setState(() { _results = list; _isLoading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = 'Erreur lors de la recherche.'; _isLoading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Points relais'),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => context.pop()),
      ),
      body: Column(
        children: [
          _buildSearchBar(),
          Expanded(child: _buildResults()),
        ],
      ),
    );
  }

  Widget _buildSearchBar() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: const BoxDecoration(
        color: AppTheme.surfaceDark,
        border: Border(bottom: BorderSide(color: AppTheme.dividerDark)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(children: [
            Expanded(
              child: TextField(
                controller: _cityCtl,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: InputDecoration(
                  hintText: 'Ville...',
                  prefixIcon: const Icon(Icons.location_city),
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onSubmitted: (_) => _search(),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              height: 44,
              child: ElevatedButton(
                onPressed: _isLoading ? null : _search,
                style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 16)),
                child: const Icon(Icons.search, size: 20),
              ),
            ),
          ]),
          if (_showAdvanced) ...[
            const SizedBox(height: 10),
            TextField(
              controller: _addressCtl,
              style: const TextStyle(color: AppTheme.textLight),
              decoration: InputDecoration(
                hintText: 'Adresse...',
                prefixIcon: const Icon(Icons.location_on),
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onSubmitted: (_) => _search(),
            ),
          ],
          const SizedBox(height: 6),
          GestureDetector(
            onTap: () => setState(() => _showAdvanced = !_showAdvanced),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(_showAdvanced ? Icons.expand_less : Icons.expand_more, size: 16, color: AppTheme.primaryLight),
              const SizedBox(width: 4),
              Text(_showAdvanced ? 'Moins de filtres' : 'Plus de filtres', style: const TextStyle(fontSize: 12, color: AppTheme.primaryLight)),
            ]),
          ),
        ],
      ),
    );
  }

  Widget _buildResults() {
    if (_isLoading) return const Center(child: CircularProgressIndicator());

    if (_error != null) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
          const SizedBox(height: 12),
          Text(_error!, style: const TextStyle(color: AppTheme.textLightSecondary)),
          const SizedBox(height: 16),
          ElevatedButton.icon(onPressed: _loadActive, icon: const Icon(Icons.refresh), label: const Text('Réessayer')),
        ]),
      );
    }

    final list = _results;
    if (list == null || list.isEmpty) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.store_outlined, size: 64, color: AppTheme.textLightSecondary.withValues(alpha: 0.5)),
          const SizedBox(height: 12),
          const Text('Aucun point relais trouvé', style: TextStyle(fontSize: 16, color: AppTheme.textLightSecondary)),
          const SizedBox(height: 4),
          const Text('Essayez une autre recherche', style: TextStyle(fontSize: 13, color: AppTheme.textLightSecondary)),
        ]),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadActive,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: list.length,
        itemBuilder: (context, i) => _RelayPointCard(relayPoint: list[i]),
      ),
    );
  }
}

class _RelayPointCard extends StatelessWidget {
  const _RelayPointCard({required this.relayPoint});
  final RelayPoint relayPoint;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => _showDetail(context),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  width: 40, height: 40,
                  decoration: BoxDecoration(
                    color: AppTheme.successColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.store, color: AppTheme.successColor, size: 20),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(relayPoint.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15, color: AppTheme.textLight)),
                    if (relayPoint.city != null)
                      Text(relayPoint.city!, style: const TextStyle(fontSize: 13, color: AppTheme.textLightSecondary)),
                  ]),
                ),
                _StatusBadge(relayPoint.status),
              ]),
              const SizedBox(height: 10),
              Row(children: [
                const Icon(Icons.location_on, size: 14, color: AppTheme.textLightSecondary),
                const SizedBox(width: 4),
                Flexible(child: Text(relayPoint.address, style: const TextStyle(fontSize: 13, color: AppTheme.textLightSecondary), overflow: TextOverflow.ellipsis)),
              ]),
              const SizedBox(height: 6),
              Wrap(spacing: 8, runSpacing: 4, children: [
                _Chip(Icons.scale, '${relayPoint.capacityWeightGrams}g'),
                _Chip(Icons.straighten, '${relayPoint.capacityHeightCm}×${relayPoint.capacityWidthCm}cm'),
                if (relayPoint.openingHours != null) _Chip(Icons.schedule, relayPoint.openingHours!),
              ]),
            ],
          ),
        ),
      ),
    );
  }

  void _showDetail(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceDark,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.6,
        minChildSize: 0.3,
        maxChildSize: 0.85,
        expand: false,
        builder: (ctx, scroll) => SingleChildScrollView(
          controller: scroll,
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: AppTheme.dividerDark, borderRadius: BorderRadius.circular(2)))),
              const SizedBox(height: 20),
              Row(children: [
                Container(
                  width: 56, height: 56,
                  decoration: BoxDecoration(color: AppTheme.successColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(14)),
                  child: const Icon(Icons.store, color: AppTheme.successColor, size: 28),
                ),
                const SizedBox(width: 16),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(relayPoint.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.textLight)),
                  if (relayPoint.city != null) Text(relayPoint.city!, style: const TextStyle(color: AppTheme.textLightSecondary)),
                ])),
                _StatusBadge(relayPoint.status),
              ]),
              const SizedBox(height: 20),
              _DetailRow(Icons.location_on, 'Adresse', relayPoint.address),
              if (relayPoint.latitude != null && relayPoint.longitude != null)
                _DetailRow(Icons.my_location, 'Coordonnées', '${relayPoint.latitude}, ${relayPoint.longitude}'),
              _DetailRow(Icons.scale, 'Poids max', '${relayPoint.capacityWeightGrams}g'),
              _DetailRow(Icons.straighten, 'Dimensions max', '${relayPoint.capacityHeightCm} × ${relayPoint.capacityWidthCm} cm'),
              if (relayPoint.contactPerson != null) _DetailRow(Icons.person, 'Contact', relayPoint.contactPerson!),
              if (relayPoint.contactPhone != null) _DetailRow(Icons.phone, 'Téléphone', relayPoint.contactPhone!),
              if (relayPoint.contactEmail != null) _DetailRow(Icons.email, 'Email', relayPoint.contactEmail!),
              if (relayPoint.openingHours != null) _DetailRow(Icons.schedule, 'Horaires', relayPoint.openingHours!),
              if (relayPoint.specialInstructions != null) _DetailRow(Icons.info_outline, 'Instructions', relayPoint.specialInstructions!),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge(this.status);
  final String status;

  @override
  Widget build(BuildContext context) {
    Color color;
    String label;
    switch (status) {
      case 'active': color = AppTheme.successColor; label = 'Actif'; break;
      case 'maintenance': color = AppTheme.warningColor; label = 'Maintenance'; break;
      case 'full': color = AppTheme.errorColor; label = 'Complet'; break;
      default: color = AppTheme.textLightSecondary; label = status;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(8)),
      child: Text(label, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w600)),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip(this.icon, this.label);
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(color: AppTheme.cardDark, borderRadius: BorderRadius.circular(8)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 12, color: AppTheme.textLightSecondary),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary), overflow: TextOverflow.ellipsis),
      ]),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow(this.icon, this.label, this.value);
  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 18, color: AppTheme.textLightSecondary),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary)),
          Text(value, style: const TextStyle(fontSize: 14, color: AppTheme.textLight)),
        ])),
      ]),
    );
  }
}
