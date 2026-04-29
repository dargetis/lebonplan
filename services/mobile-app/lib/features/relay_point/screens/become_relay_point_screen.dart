import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/dio_client.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';
import '../../../app/widgets/form_bottom_sheet.dart';

class BecomeRelayPointScreen extends ConsumerStatefulWidget {
  const BecomeRelayPointScreen({super.key});

  @override
  ConsumerState<BecomeRelayPointScreen> createState() => _BecomeRelayPointScreenState();
}

class _BecomeRelayPointScreenState extends ConsumerState<BecomeRelayPointScreen> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;
  String? _error;

  // Champs du formulaire
  final _nameController = TextEditingController();
  final _addressController = TextEditingController();
  final _cityController = TextEditingController();
  final _latitudeController = TextEditingController();
  final _longitudeController = TextEditingController();
  final _capacityWeightController = TextEditingController(text: '50000');
  final _capacityHeightController = TextEditingController(text: '200');
  final _capacityWidthController = TextEditingController(text: '200');
  final _contactPersonController = TextEditingController();
  final _contactPhoneController = TextEditingController();
  final _contactEmailController = TextEditingController();
  final _openingHoursController = TextEditingController();
  final _specialInstructionsController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();
    _addressController.dispose();
    _cityController.dispose();
    _latitudeController.dispose();
    _longitudeController.dispose();
    _capacityWeightController.dispose();
    _capacityHeightController.dispose();
    _capacityWidthController.dispose();
    _contactPersonController.dispose();
    _contactPhoneController.dispose();
    _contactEmailController.dispose();
    _openingHoursController.dispose();
    _specialInstructionsController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final request = BecomeRelayPointRequest(
        name: _nameController.text.trim(),
        address: _addressController.text.trim(),
        city: _cityController.text.trim(),
        latitude: double.tryParse(_latitudeController.text.trim()),
        longitude: double.tryParse(_longitudeController.text.trim()),
        capacityWeightGrams: int.tryParse(_capacityWeightController.text.trim()) ?? 50000,
        capacityHeightCm: int.tryParse(_capacityHeightController.text.trim()) ?? 200,
        capacityWidthCm: int.tryParse(_capacityWidthController.text.trim()) ?? 200,
        contactPerson: _contactPersonController.text.trim().isNotEmpty
            ? _contactPersonController.text.trim()
            : null,
        contactPhone: _contactPhoneController.text.trim().isNotEmpty
            ? _contactPhoneController.text.trim()
            : null,
        contactEmail: _contactEmailController.text.trim().isNotEmpty
            ? _contactEmailController.text.trim()
            : null,
        openingHours: _openingHoursController.text.trim().isNotEmpty
            ? _openingHoursController.text.trim()
            : null,
        specialInstructions: _specialInstructionsController.text.trim().isNotEmpty
            ? _specialInstructionsController.text.trim()
            : null,
      );

      final repository = ref.read(logisticsRepositoryProvider);
      await repository.becomeRelayPoint(request);

      if (mounted) {
        ref.read(authProvider.notifier).completeOnboarding();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Point relais créé avec succès !'),
            backgroundColor: AppTheme.successColor,
          ),
        );
        context.go(AppRoutes.home);
      }
    } catch (e) {
      final errorMsg = _extractError(e);
      if (errorMsg.contains('déjà') && mounted) {
        ref.read(authProvider.notifier).completeOnboarding();
        context.go(AppRoutes.home);
        return;
      }
      setState(() {
        _error = errorMsg;
        _isLoading = false;
      });
    }
  }

  String _extractError(Object e) {
    if (e is DioException) {
      if (e.error is ApiException) {
        return (e.error as ApiException).message;
      }
      final data = e.response?.data;
      if (data is Map<String, dynamic> && data.containsKey('message')) {
        final msg = data['message'];
        if (msg is List) return msg.join(', ');
        return msg.toString();
      }
      final code = e.response?.statusCode;
      if (code == 400) return 'Données invalides. Vérifiez les champs obligatoires.';
      if (code == 403) return 'Accès refusé. Vous devez avoir le rôle point relais.';
      if (code == 409) return 'Vous avez déjà un point relais.';
    }
    return 'Erreur lors de la création. Veuillez réessayer.';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Devenir point relais'),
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
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Header
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      AppTheme.successColor.withValues(alpha: 0.15),
                      AppTheme.successColor.withValues(alpha: 0.05),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: AppTheme.successColor.withValues(alpha: 0.3),
                  ),
                ),
                child: const Column(
                  children: [
                    Icon(Icons.store, size: 48, color: AppTheme.successColor),
                    SizedBox(height: 12),
                    Text(
                      'Créer votre point relais',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.textLight,
                      ),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Remplissez les informations pour enregistrer votre point relais dans le réseau LeBonPlan',
                      style: TextStyle(color: AppTheme.textLightSecondary),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // Erreur
              if (_error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppTheme.errorColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.error_outline, color: AppTheme.errorColor),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(_error!, style: const TextStyle(color: AppTheme.errorColor)),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // Informations générales
              FormSection(
                title: 'Informations générales',
                icon: Icons.info_outline,
                children: [
                  FormTextField(
                    controller: _nameController,
                    labelText: 'Nom du point relais',
                    hintText: 'Ex: Boutique de Marie',
                    prefixIcon: Icons.store,
                    isRequired: true,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _addressController,
                    labelText: 'Adresse complète',
                    hintText: 'Ex: 123 Rue du Commerce, Akwa',
                    prefixIcon: Icons.location_on,
                    isRequired: true,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _cityController,
                    labelText: 'Ville',
                    hintText: 'Ex: Douala',
                    prefixIcon: Icons.location_city,
                    isRequired: true,
                    validator: (v) => v?.trim().isEmpty == true ? 'La ville est requise' : null,
                  ),
                ],
              ),

              // Géolocalisation
              FormSection(
                title: 'Géolocalisation',
                icon: Icons.my_location,
                children: [
                  const Text(
                    'Les coordonnées GPS sont obligatoires pour que les clients puissent trouver votre point relais.',
                    style: TextStyle(color: AppTheme.textLightSecondary, fontSize: 13),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: FormTextField(
                          controller: _latitudeController,
                          labelText: 'Latitude',
                          hintText: 'Ex: 4.0511',
                          prefixIcon: Icons.north,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          isRequired: true,
                          validator: (v) {
                            if (v?.trim().isEmpty == true) return 'Requis';
                            final val = double.tryParse(v!.trim());
                            if (val == null || val < -90 || val > 90) return 'Invalide';
                            return null;
                          },
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: FormTextField(
                          controller: _longitudeController,
                          labelText: 'Longitude',
                          hintText: 'Ex: 9.7679',
                          prefixIcon: Icons.east,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          isRequired: true,
                          validator: (v) {
                            if (v?.trim().isEmpty == true) return 'Requis';
                            final val = double.tryParse(v!.trim());
                            if (val == null || val < -180 || val > 180) return 'Invalide';
                            return null;
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              // Capacités
              FormSection(
                title: 'Capacités de stockage',
                icon: Icons.inventory_2,
                children: [
                  FormTextField(
                    controller: _capacityWeightController,
                    labelText: 'Poids max (grammes)',
                    hintText: 'Ex: 50000',
                    prefixIcon: Icons.scale,
                    keyboardType: TextInputType.number,
                    isRequired: true,
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: FormTextField(
                          controller: _capacityHeightController,
                          labelText: 'Hauteur max (cm)',
                          hintText: 'Ex: 200',
                          prefixIcon: Icons.height,
                          keyboardType: TextInputType.number,
                          isRequired: true,
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: FormTextField(
                          controller: _capacityWidthController,
                          labelText: 'Largeur max (cm)',
                          hintText: 'Ex: 200',
                          prefixIcon: Icons.straighten,
                          keyboardType: TextInputType.number,
                          isRequired: true,
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              // Contact
              FormSection(
                title: 'Contact',
                icon: Icons.phone,
                children: [
                  FormTextField(
                    controller: _contactPersonController,
                    labelText: 'Personne de contact',
                    hintText: 'Ex: Marie Dupont',
                    prefixIcon: Icons.person,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _contactPhoneController,
                    labelText: 'Téléphone',
                    hintText: 'Ex: +237 690 000 000',
                    prefixIcon: Icons.phone,
                    keyboardType: TextInputType.phone,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _contactEmailController,
                    labelText: 'Email',
                    hintText: 'Ex: contact@monrelais.cm',
                    prefixIcon: Icons.email,
                    keyboardType: TextInputType.emailAddress,
                  ),
                ],
              ),

              // Infos complémentaires
              FormSection(
                title: 'Informations complémentaires',
                icon: Icons.schedule,
                children: [
                  FormTextField(
                    controller: _openingHoursController,
                    labelText: 'Horaires d\'ouverture',
                    hintText: 'Ex: Lun-Ven: 8h-18h, Sam: 9h-14h',
                    prefixIcon: Icons.schedule,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _specialInstructionsController,
                    labelText: 'Instructions spéciales',
                    hintText: 'Ex: À côté de la pharmacie',
                    prefixIcon: Icons.info_outline,
                    maxLines: 3,
                  ),
                ],
              ),

              // Bouton submit
              const SizedBox(height: 8),
              FormSubmitButton(
                onPressed: _submit,
                label: 'Créer mon point relais',
                icon: Icons.store,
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
