import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/api_error_handler.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/form_bottom_sheet.dart';

class EditTransporterScreen extends ConsumerStatefulWidget {
  const EditTransporterScreen({super.key, required this.transporter});

  final Transporter transporter;

  @override
  ConsumerState<EditTransporterScreen> createState() => _EditTransporterScreenState();
}

class _EditTransporterScreenState extends ConsumerState<EditTransporterScreen> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;
  String? _error;

  late final _nameCtl = TextEditingController(text: widget.transporter.name);
  late String _type = widget.transporter.type;
  late final _weightCtl = TextEditingController(text: '${widget.transporter.capacityWeightGrams}');
  late final _heightCtl = TextEditingController(text: '${widget.transporter.capacityHeightCm ?? ''}');
  late final _widthCtl = TextEditingController(text: '${widget.transporter.capacityWidthCm ?? ''}');
  late final _zonesCtl = TextEditingController(
    text: formatTransporterZones(widget.transporter.zones),
  );
  late final _phoneCtl = TextEditingController(text: widget.transporter.phoneNumber ?? '');
  late final _emailCtl = TextEditingController(text: widget.transporter.email ?? '');
  late final _licenseCtl = TextEditingController(text: widget.transporter.licenseNumber ?? '');
  late final _vehicleCtl = TextEditingController(text: widget.transporter.vehicleInfo ?? '');

  @override
  void dispose() {
    _nameCtl.dispose();
    _weightCtl.dispose();
    _heightCtl.dispose();
    _widthCtl.dispose();
    _zonesCtl.dispose();
    _phoneCtl.dispose();
    _emailCtl.dispose();
    _licenseCtl.dispose();
    _vehicleCtl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() { _isLoading = true; _error = null; });

    try {
      final t = widget.transporter;
      final w = int.tryParse(_weightCtl.text.trim());
      final h = int.tryParse(_heightCtl.text.trim());
      final wd = int.tryParse(_widthCtl.text.trim());
      final newZones = parseTransporterZonesInput(_zonesCtl.text.trim());
      final currentZones = t.zones ?? const <String>[];
      final zonesChanged = !_listEquals(newZones, currentZones);

      final request = UpdateTransporterRequest(
        name: _nameCtl.text.trim() != t.name ? _nameCtl.text.trim() : null,
        type: _type != t.type ? _type : null,
        capacityWeightGrams:
            w != null && w != t.capacityWeightGrams ? w : null,
        capacityHeightCm: h != t.capacityHeightCm ? h : null,
        capacityWidthCm: wd != t.capacityWidthCm ? wd : null,
        zones: zonesChanged ? newZones : null,
        phoneNumber: _phoneCtl.text.trim() != (t.phoneNumber ?? '')
            ? _phoneCtl.text.trim()
            : null,
        email: _emailCtl.text.trim() != (t.email ?? '')
            ? _emailCtl.text.trim()
            : null,
        licenseNumber: _licenseCtl.text.trim() != (t.licenseNumber ?? '')
            ? _licenseCtl.text.trim()
            : null,
        vehicleInfo: _vehicleCtl.text.trim() != (t.vehicleInfo ?? '')
            ? _vehicleCtl.text.trim()
            : null,
      );

      if (request.isEmpty) {
        if (mounted) context.pop(true);
        return;
      }

      final repo = ref.read(logisticsRepositoryProvider);
      await repo.updateTransporter(t.id, request);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profil transporteur mis à jour'), backgroundColor: AppTheme.successColor),
        );
        context.pop(true);
      }
    } catch (e) {
      setState(() {
        _error = ApiErrorHandler.extract(
          e,
          fallback: 'Erreur lors de la mise à jour.',
        );
        _isLoading = false;
      });
    }
  }

  static bool _listEquals(List<String> a, List<String> b) {
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] != b[i]) return false;
    }
    return true;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Modifier le transporteur'),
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

              FormSection(title: 'Identité', icon: Icons.badge, children: [
                FormTextField(controller: _nameCtl, labelText: 'Nom', prefixIcon: Icons.local_shipping, isRequired: true),
                const SizedBox(height: 16),
                _TypeDropdown(value: _type, onChanged: (v) => setState(() => _type = v ?? _type)),
                const SizedBox(height: 16),
                FormTextField(controller: _zonesCtl, labelText: 'Zones de couverture', prefixIcon: Icons.map, isRequired: true, hintText: 'Ex: cm:douala, cm:yaounde'),
              ]),

              FormSection(title: 'Capacités', icon: Icons.inventory_2, children: [
                FormTextField(controller: _weightCtl, labelText: 'Poids max (g)', prefixIcon: Icons.scale, keyboardType: TextInputType.number, isRequired: true),
                const SizedBox(height: 16),
                Row(children: [
                  Expanded(child: FormTextField(controller: _heightCtl, labelText: 'Hauteur max (cm)', prefixIcon: Icons.height, keyboardType: TextInputType.number, isRequired: true)),
                  const SizedBox(width: 16),
                  Expanded(child: FormTextField(controller: _widthCtl, labelText: 'Largeur max (cm)', prefixIcon: Icons.straighten, keyboardType: TextInputType.number, isRequired: true)),
                ]),
              ]),

              FormSection(title: 'Contact & véhicule', icon: Icons.phone, children: [
                FormTextField(controller: _phoneCtl, labelText: 'Téléphone', prefixIcon: Icons.phone, keyboardType: TextInputType.phone, isRequired: true),
                const SizedBox(height: 16),
                FormTextField(controller: _emailCtl, labelText: 'Email', prefixIcon: Icons.email, keyboardType: TextInputType.emailAddress),
                const SizedBox(height: 16),
                FormTextField(controller: _licenseCtl, labelText: 'Numéro de permis', prefixIcon: Icons.credit_card),
                const SizedBox(height: 16),
                FormTextField(controller: _vehicleCtl, labelText: 'Infos véhicule', prefixIcon: Icons.directions_car, hintText: 'Ex: Toyota Hilux blanche'),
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

class _TypeDropdown extends StatelessWidget {
  const _TypeDropdown({required this.value, required this.onChanged});
  final String value;
  final ValueChanged<String?> onChanged;

  static const _labels = {
    'TAXI': 'Taxi', 'MOTO': 'Moto', 'VELO': 'Vélo',
    'CARGO': 'Cargo', 'BUS': 'Bus', 'CAMION': 'Camion',
  };

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Type de véhicule *', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500, color: AppTheme.textLight)),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          initialValue: value,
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
