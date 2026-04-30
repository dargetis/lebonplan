import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/api_error_handler.dart';
import '../../../app/models/agency.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/widgets/form_bottom_sheet.dart';

class EditAgencyScreen extends ConsumerStatefulWidget {
  const EditAgencyScreen({super.key, required this.agency});

  final Agency agency;

  @override
  ConsumerState<EditAgencyScreen> createState() => _EditAgencyScreenState();
}

class _EditAgencyScreenState extends ConsumerState<EditAgencyScreen> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;
  String? _error;

  late final _nameCtl = TextEditingController(text: widget.agency.name);
  late final _descriptionCtl =
      TextEditingController(text: widget.agency.description ?? '');
  late final _phoneCtl =
      TextEditingController(text: widget.agency.phoneNumber ?? '');
  late final _emailCtl = TextEditingController(text: widget.agency.email ?? '');
  late final _addressCtl =
      TextEditingController(text: widget.agency.address ?? '');
  late final _cityCtl = TextEditingController(text: widget.agency.city ?? '');
  late final _licenseCtl =
      TextEditingController(text: widget.agency.licenseNumber ?? '');

  @override
  void dispose() {
    _nameCtl.dispose();
    _descriptionCtl.dispose();
    _phoneCtl.dispose();
    _emailCtl.dispose();
    _addressCtl.dispose();
    _cityCtl.dispose();
    _licenseCtl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final a = widget.agency;
      final request = UpdateAgencyRequest(
        name: _nameCtl.text.trim() != a.name ? _nameCtl.text.trim() : null,
        description: _descriptionCtl.text.trim() != (a.description ?? '')
            ? (_descriptionCtl.text.trim().isEmpty
                ? null
                : _descriptionCtl.text.trim())
            : null,
        phoneNumber: _phoneCtl.text.trim() != (a.phoneNumber ?? '')
            ? _phoneCtl.text.trim()
            : null,
        email: _emailCtl.text.trim() != (a.email ?? '')
            ? _emailCtl.text.trim()
            : null,
        address: _addressCtl.text.trim() != (a.address ?? '')
            ? _addressCtl.text.trim()
            : null,
        city: _cityCtl.text.trim() != (a.city ?? '')
            ? _cityCtl.text.trim()
            : null,
        licenseNumber: _licenseCtl.text.trim() != (a.licenseNumber ?? '')
            ? _licenseCtl.text.trim()
            : null,
      );

      // Short-circuit if nothing changed.
      if (request.toJson().isEmpty) {
        if (mounted) context.pop(true);
        return;
      }

      final repo = ref.read(logisticsRepositoryProvider);
      await repo.updateMyAgency(request);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Agence mise à jour'),
            backgroundColor: AppTheme.successColor,
          ),
        );
        context.pop(true);
      }
    } catch (e) {
      setState(() {
        _error = ApiErrorHandler.extract(
          e,
          fallback: 'Erreur lors de la mise à jour de l\'agence.',
        );
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Modifier l\'agence'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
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
                    const Icon(Icons.error_outline,
                        color: AppTheme.errorColor),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(_error!,
                          style: const TextStyle(color: AppTheme.errorColor)),
                    ),
                  ]),
                ),
                const SizedBox(height: 16),
              ],
              FormSection(
                title: 'Informations générales',
                icon: Icons.business,
                children: [
                  FormTextField(
                    controller: _nameCtl,
                    labelText: 'Nom de l\'agence',
                    hintText: 'Ex: LeBonPlan Logistics',
                    prefixIcon: Icons.badge,
                    isRequired: true,
                    textCapitalization: TextCapitalization.words,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _descriptionCtl,
                    labelText: 'Description',
                    hintText: 'Ex: Spécialiste logistique Cameroun',
                    prefixIcon: Icons.description_outlined,
                    maxLines: 3,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _licenseCtl,
                    labelText: 'Numéro de licence',
                    hintText: 'Ex: LIC-2025-0001',
                    prefixIcon: Icons.credit_card,
                    isRequired: true,
                  ),
                ],
              ),
              FormSection(
                title: 'Contact',
                icon: Icons.contact_phone_outlined,
                children: [
                  FormTextField(
                    controller: _phoneCtl,
                    labelText: 'Téléphone',
                    hintText: '+237 6XX XXX XXX',
                    prefixIcon: Icons.phone_outlined,
                    keyboardType: TextInputType.phone,
                    isRequired: true,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _emailCtl,
                    labelText: 'Email',
                    hintText: 'contact@agence.cm',
                    prefixIcon: Icons.email_outlined,
                    keyboardType: TextInputType.emailAddress,
                    isRequired: true,
                  ),
                ],
              ),
              FormSection(
                title: 'Adresse',
                icon: Icons.location_on_outlined,
                children: [
                  FormTextField(
                    controller: _addressCtl,
                    labelText: 'Adresse du siège',
                    hintText: 'Ex: 123 Rue du Commerce',
                    prefixIcon: Icons.home_outlined,
                    isRequired: true,
                    maxLines: 2,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _cityCtl,
                    labelText: 'Ville',
                    hintText: 'Ex: Douala',
                    prefixIcon: Icons.location_city_outlined,
                    isRequired: true,
                    textCapitalization: TextCapitalization.words,
                  ),
                ],
              ),
              const SizedBox(height: 8),
              FormSubmitButton(
                onPressed: _submit,
                label: 'Enregistrer',
                icon: Icons.save,
                isLoading: _isLoading,
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}
