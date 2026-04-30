import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/api/api_error_handler.dart';
import '../../../app/models/models.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/router/router.dart';
import '../../../app/theme/app_theme.dart';

class SearchRelayPointsScreen extends ConsumerStatefulWidget {
  const SearchRelayPointsScreen({super.key});

  @override
  ConsumerState<SearchRelayPointsScreen> createState() =>
      _SearchRelayPointsScreenState();
}

class _SearchRelayPointsScreenState
    extends ConsumerState<SearchRelayPointsScreen> {
  final _cityCtl = TextEditingController();
  final _addressCtl = TextEditingController();
  final _weightCtl = TextEditingController();
  final _heightCtl = TextEditingController();
  final _widthCtl = TextEditingController();
  final _radiusCtl = TextEditingController();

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
    _weightCtl.dispose();
    _heightCtl.dispose();
    _widthCtl.dispose();
    _radiusCtl.dispose();
    super.dispose();
  }

  Future<void> _loadActive() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final weightG = _parseInt(_weightCtl.text) != null
          ? (_parseInt(_weightCtl.text)! * 1000)
          : null;
      final list = await repo.getActiveRelayPoints(
        packageWeightGrams: weightG,
        packageHeightCm: _parseInt(_heightCtl.text),
        packageWidthCm: _parseInt(_widthCtl.text),
      );
      if (mounted) setState(() { _results = list; _isLoading = false; });
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = ApiErrorHandler.extract(e,
              fallback: 'Impossible de charger les points relais.');
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _search() async {
    FocusScope.of(context).unfocus();
    final city = _cityCtl.text.trim();
    final address = _addressCtl.text.trim();
    final weightG = _parseInt(_weightCtl.text) != null
        ? (_parseInt(_weightCtl.text)! * 1000)
        : null;

    if (city.isEmpty && address.isEmpty && weightG == null &&
        _heightCtl.text.trim().isEmpty && _widthCtl.text.trim().isEmpty &&
        _radiusCtl.text.trim().isEmpty) {
      _loadActive();
      return;
    }

    setState(() { _isLoading = true; _error = null; });
    try {
      final repo = ref.read(logisticsRepositoryProvider);
      final list = await repo.searchRelayPoints(
        city: city.isNotEmpty ? city : null,
        address: address.isNotEmpty ? address : null,
        packageWeightGrams: weightG,
        packageHeightCm: _parseInt(_heightCtl.text),
        packageWidthCm: _parseInt(_widthCtl.text),
        radiusKm: _parseDouble(_radiusCtl.text),
      );
      if (mounted) setState(() { _results = list; _isLoading = false; });
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = ApiErrorHandler.extract(e,
              fallback: 'Erreur lors de la recherche.');
          _isLoading = false;
        });
      }
    }
  }

  int? _parseInt(String text) {
    final v = text.trim();
    if (v.isEmpty) return null;
    return int.tryParse(v);
  }

  double? _parseDouble(String text) {
    final v = text.trim();
    if (v.isEmpty) return null;
    return double.tryParse(v);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Points relais'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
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
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 4),
      decoration: const BoxDecoration(
        color: AppTheme.surfaceDark,
        border: Border(bottom: BorderSide(color: AppTheme.dividerDark)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // City + search button
          Row(children: [
            Expanded(
              child: TextField(
                controller: _cityCtl,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: InputDecoration(
                  hintText: 'Ville…',
                  prefixIcon: const Icon(Icons.location_city),
                  isDense: true,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  border:
                      OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onSubmitted: (_) => _search(),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              height: 44,
              child: ElevatedButton(
                onPressed: _isLoading ? null : _search,
                style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 16)),
                child: const Icon(Icons.search, size: 20),
              ),
            ),
          ]),

          // Advanced filters
          if (_showAdvanced) ...[
            const SizedBox(height: 8),
            TextField(
              controller: _addressCtl,
              style: const TextStyle(color: AppTheme.textLight),
              decoration: InputDecoration(
                hintText: 'Adresse…',
                prefixIcon: const Icon(Icons.location_on),
                isDense: true,
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                border:
                    OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onSubmitted: (_) => _search(),
            ),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: _NumField(controller: _weightCtl, hint: 'Poids max (kg)', icon: Icons.scale)),
              const SizedBox(width: 8),
              Expanded(child: _NumField(controller: _heightCtl, hint: 'Haut. max (cm)', icon: Icons.height)),
              const SizedBox(width: 8),
              Expanded(child: _NumField(controller: _widthCtl, hint: 'Larg. max (cm)', icon: Icons.width_normal)),
            ]),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: _NumField(controller: _radiusCtl, hint: 'Rayon (km)', icon: Icons.radar, isDouble: true)),
              const SizedBox(width: 8),
              TextButton.icon(
                onPressed: _clearFilters,
                icon: const Icon(Icons.clear, size: 16),
                label: const Text('Réinitialiser', style: TextStyle(fontSize: 13)),
                style: TextButton.styleFrom(
                  foregroundColor: AppTheme.errorColor,
                ),
              ),
            ]),
          ],

          const SizedBox(height: 4),
          GestureDetector(
            onTap: () => setState(() => _showAdvanced = !_showAdvanced),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(_showAdvanced ? Icons.expand_less : Icons.expand_more,
                  size: 16, color: AppTheme.primaryLight),
              const SizedBox(width: 4),
              Text(
                _showAdvanced ? 'Moins de filtres' : 'Filtres avancés',
                style: const TextStyle(fontSize: 12, color: AppTheme.primaryLight),
              ),
            ]),
          ),
          const SizedBox(height: 4),
        ],
      ),
    );
  }

  void _clearFilters() {
    _cityCtl.clear();
    _addressCtl.clear();
    _weightCtl.clear();
    _heightCtl.clear();
    _widthCtl.clear();
    _radiusCtl.clear();
    _loadActive();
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
          ElevatedButton.icon(
            onPressed: _loadActive,
            icon: const Icon(Icons.refresh),
            label: const Text('Réessayer'),
          ),
        ]),
      );
    }

    final list = _results;
    if (list == null || list.isEmpty) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.store_outlined,
              size: 64, color: AppTheme.textLightSecondary.withValues(alpha: 0.5)),
          const SizedBox(height: 12),
          const Text('Aucun point relais trouvé',
              style: TextStyle(fontSize: 16, color: AppTheme.textLightSecondary)),
          const SizedBox(height: 4),
          const Text('Essayez des filtres différents',
              style: TextStyle(fontSize: 13, color: AppTheme.textLightSecondary)),
        ]),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadActive,
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: list.length,
        itemBuilder: (_, i) => _RelayPointCard(relayPoint: list[i]),
      ),
    );
  }
}

class _NumField extends StatelessWidget {
  const _NumField({
    required this.controller,
    required this.hint,
    required this.icon,
    this.isDouble = false,
  });

  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final bool isDouble;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      style: const TextStyle(color: AppTheme.textLight, fontSize: 13),
      keyboardType: isDouble
          ? const TextInputType.numberWithOptions(decimal: true)
          : TextInputType.number,
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: const TextStyle(fontSize: 12),
        prefixIcon: Icon(icon, size: 16),
        isDense: true,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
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
      margin: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => context.push(
          AppRoutes.relayPointDetail,
          extra: {'id': relayPoint.id},
        ),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: AppTheme.successColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.store,
                      color: AppTheme.successColor, size: 20),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        relayPoint.name,
                        style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 15,
                            color: AppTheme.textLight),
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (relayPoint.city != null)
                        Text(
                          relayPoint.city!,
                          style: const TextStyle(
                              fontSize: 13,
                              color: AppTheme.textLightSecondary),
                        ),
                    ],
                  ),
                ),
                _StatusChip(relayPoint.status),
              ]),
              const SizedBox(height: 8),
              Row(children: [
                const Icon(Icons.location_on,
                    size: 14, color: AppTheme.textLightSecondary),
                const SizedBox(width: 4),
                Flexible(
                  child: Text(
                    relayPoint.address,
                    style: const TextStyle(
                        fontSize: 12, color: AppTheme.textLightSecondary),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ]),
              const SizedBox(height: 6),
              Wrap(spacing: 8, runSpacing: 4, children: [
                _Chip(Icons.scale,
                    '${(relayPoint.capacityWeightGrams / 1000).toStringAsFixed(1)} kg'),
                _Chip(Icons.straighten,
                    '${relayPoint.capacityHeightCm}×${relayPoint.capacityWidthCm}cm'),
                if (relayPoint.openingHours != null)
                  _Chip(Icons.schedule, relayPoint.openingHours!),
              ]),
              const SizedBox(height: 6),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  Text(
                    'Voir le détail',
                    style: const TextStyle(
                      color: AppTheme.primaryLight,
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const Icon(Icons.chevron_right,
                      color: AppTheme.primaryLight, size: 16),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip(this.status);
  final String status;

  @override
  Widget build(BuildContext context) {
    final (color, label) = switch (status) {
      'active' => (AppTheme.successColor, 'Actif'),
      'maintenance' => (AppTheme.warningColor, 'Maintenance'),
      'full' => (AppTheme.errorColor, 'Complet'),
      _ => (AppTheme.textLightSecondary, status),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        label,
        style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w600),
      ),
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
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 12, color: AppTheme.textLightSecondary),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
              fontSize: 12, color: AppTheme.textLightSecondary),
          overflow: TextOverflow.ellipsis,
        ),
      ]),
    );
  }
}
