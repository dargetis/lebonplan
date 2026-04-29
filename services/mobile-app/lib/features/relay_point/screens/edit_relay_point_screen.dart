import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/dio_client.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/form_bottom_sheet.dart';

class EditRelayPointScreen extends ConsumerStatefulWidget {
  const EditRelayPointScreen({super.key, required this.relayPoint});

  final RelayPoint relayPoint;

  @override
  ConsumerState<EditRelayPointScreen> createState() => _EditRelayPointScreenState();
}

class _EditRelayPointScreenState extends ConsumerState<EditRelayPointScreen> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;
  String? _error;

  late final _nameCtl = TextEditingController(text: widget.relayPoint.name);
  late final _addressCtl = TextEditingController(text: widget.relayPoint.address);
  late final _cityCtl = TextEditingController(text: widget.relayPoint.city ?? '');
  late final _latCtl = TextEditingController(text: widget.relayPoint.latitude?.toString() ?? '');
  late final _lngCtl = TextEditingController(text: widget.relayPoint.longitude?.toString() ?? '');
  late final _weightCtl = TextEditingController(text: '${widget.relayPoint.capacityWeightGrams}');
  late final _heightCtl = TextEditingController(text: '${widget.relayPoint.capacityHeightCm}');
  late final _widthCtl = TextEditingController(text: '${widget.relayPoint.capacityWidthCm}');
  late final _personCtl = TextEditingController(text: widget.relayPoint.contactPerson ?? '');
  late final _phoneCtl = TextEditingController(text: widget.relayPoint.contactPhone ?? '');
  late final _emailCtl = TextEditingController(text: widget.relayPoint.contactEmail ?? '');
  late final _hoursCtl = TextEditingController(text: widget.relayPoint.openingHours ?? '');
  late final _instructionsCtl = TextEditingController(text: widget.relayPoint.specialInstructions ?? '');
  late String _status = widget.relayPoint.status;

  @override
  void dispose() {
    for (final c in [_nameCtl, _addressCtl, _cityCtl, _latCtl, _lngCtl, _weightCtl, _heightCtl, _widthCtl, _personCtl, _phoneCtl, _emailCtl, _hoursCtl, _instructionsCtl]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() { _isLoading = true; _error = null; });

    try {
      final data = <String, dynamic>{};
      final rp = widget.relayPoint;

      if (_nameCtl.text.trim() != rp.name) data['name'] = _nameCtl.text.trim();
      if (_addressCtl.text.trim() != rp.address) data['address'] = _addressCtl.text.trim();
      if (_cityCtl.text.trim() != (rp.city ?? '')) data['city'] = _cityCtl.text.trim();
      final lat = double.tryParse(_latCtl.text.trim());
      if (lat != rp.latitude) data['latitude'] = lat?.toString();
      final lng = double.tryParse(_lngCtl.text.trim());
      if (lng != rp.longitude) data['longitude'] = lng?.toString();
      final w = int.tryParse(_weightCtl.text.trim());
      if (w != null && w != rp.capacityWeightGrams) data['capacityWeightGrams'] = w;
      final h = int.tryParse(_heightCtl.text.trim());
      if (h != null && h != rp.capacityHeightCm) data['capacityHeightCm'] = h;
      final wd = int.tryParse(_widthCtl.text.trim());
      if (wd != null && wd != rp.capacityWidthCm) data['capacityWidthCm'] = wd;
      if (_personCtl.text.trim() != (rp.contactPerson ?? '')) data['contactPerson'] = _personCtl.text.trim();
      if (_phoneCtl.text.trim() != (rp.contactPhone ?? '')) data['contactPhone'] = _phoneCtl.text.trim();
      if (_emailCtl.text.trim() != (rp.contactEmail ?? '')) data['contactEmail'] = _emailCtl.text.trim();
      if (_hoursCtl.text.trim() != (rp.openingHours ?? '')) data['openingHours'] = _hoursCtl.text.trim();
      if (_instructionsCtl.text.trim() != (rp.specialInstructions ?? '')) data['specialInstructions'] = _instructionsCtl.text.trim();
      if (_status != rp.status) data['status'] = _status;

      if (data.isEmpty) {
        if (mounted) context.pop(true);
        return;
      }

      final repo = ref.read(logisticsRepositoryProvider);
      await repo.updateRelayPoint(rp.id, data);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Point relais mis à jour'), backgroundColor: AppTheme.successColor),
        );
        context.pop(true);
      }
    } catch (e) {
      setState(() { _error = _extractError(e); _isLoading = false; });
    }
  }

  String _extractError(Object e) {
    if (e is DioException) {
      if (e.error is ApiException) return (e.error as ApiException).message;
      final data = e.response?.data;
      if (data is Map<String, dynamic> && data.containsKey('message')) {
        final msg = data['message'];
        if (msg is List) return msg.join(', ');
        return msg.toString();
      }
    }
    return 'Erreur lors de la mise à jour.';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Modifier le point relais'),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => context.pop()),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.errorColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(children: [
                    const Icon(Icons.error_outline, color: AppTheme.errorColor),
                    const SizedBox(width: 12),
                    Expanded(child: Text(_error!, style: const TextStyle(color: AppTheme.errorColor))),
                  ]),
                ),
                const SizedBox(height: 16),
              ],

              FormSection(title: 'Informations générales', icon: Icons.info_outline, children: [
                FormTextField(controller: _nameCtl, labelText: 'Nom du point relais', prefixIcon: Icons.store, isRequired: true),
                const SizedBox(height: 16),
                FormTextField(controller: _addressCtl, labelText: 'Adresse complète', prefixIcon: Icons.location_on, isRequired: true),
                const SizedBox(height: 16),
                FormTextField(controller: _cityCtl, labelText: 'Ville', prefixIcon: Icons.location_city, isRequired: true),
                const SizedBox(height: 16),
                _StatusDropdown(value: _status, onChanged: (v) => setState(() => _status = v ?? _status)),
              ]),

              FormSection(title: 'Géolocalisation', icon: Icons.my_location, children: [
                Row(children: [
                  Expanded(child: FormTextField(controller: _latCtl, labelText: 'Latitude', prefixIcon: Icons.north, keyboardType: const TextInputType.numberWithOptions(decimal: true))),
                  const SizedBox(width: 16),
                  Expanded(child: FormTextField(controller: _lngCtl, labelText: 'Longitude', prefixIcon: Icons.east, keyboardType: const TextInputType.numberWithOptions(decimal: true))),
                ]),
              ]),

              FormSection(title: 'Capacités de stockage', icon: Icons.inventory_2, children: [
                FormTextField(controller: _weightCtl, labelText: 'Poids max (g)', prefixIcon: Icons.scale, keyboardType: TextInputType.number, isRequired: true),
                const SizedBox(height: 16),
                Row(children: [
                  Expanded(child: FormTextField(controller: _heightCtl, labelText: 'Hauteur max (cm)', prefixIcon: Icons.height, keyboardType: TextInputType.number, isRequired: true)),
                  const SizedBox(width: 16),
                  Expanded(child: FormTextField(controller: _widthCtl, labelText: 'Largeur max (cm)', prefixIcon: Icons.straighten, keyboardType: TextInputType.number, isRequired: true)),
                ]),
              ]),

              FormSection(title: 'Contact', icon: Icons.phone, children: [
                FormTextField(controller: _personCtl, labelText: 'Personne de contact', prefixIcon: Icons.person),
                const SizedBox(height: 16),
                FormTextField(controller: _phoneCtl, labelText: 'Téléphone', prefixIcon: Icons.phone, keyboardType: TextInputType.phone),
                const SizedBox(height: 16),
                FormTextField(controller: _emailCtl, labelText: 'Email', prefixIcon: Icons.email, keyboardType: TextInputType.emailAddress),
              ]),

              FormSection(title: 'Complémentaire', icon: Icons.schedule, children: [
                FormTextField(controller: _hoursCtl, labelText: 'Horaires d\'ouverture', prefixIcon: Icons.schedule, hintText: 'Ex: Lun-Ven: 8h-18h'),
                const SizedBox(height: 16),
                FormTextField(controller: _instructionsCtl, labelText: 'Instructions spéciales', prefixIcon: Icons.info_outline, maxLines: 3),
              ]),

              const SizedBox(height: 8),
              FormSubmitButton(onPressed: _submit, label: 'Enregistrer', icon: Icons.save, isLoading: _isLoading),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusDropdown extends StatelessWidget {
  const _StatusDropdown({required this.value, required this.onChanged});
  final String value;
  final ValueChanged<String?> onChanged;

  static const _labels = {
    'active': 'Actif',
    'maintenance': 'En maintenance',
    'full': 'Complet',
  };

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Statut', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500, color: AppTheme.textLight)),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          value: _labels.containsKey(value) ? value : 'active',
          isExpanded: true,
          dropdownColor: AppTheme.surfaceDark,
          style: const TextStyle(color: AppTheme.textLight),
          items: _labels.entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList(),
          onChanged: onChanged,
        ),
      ],
    );
  }
}
