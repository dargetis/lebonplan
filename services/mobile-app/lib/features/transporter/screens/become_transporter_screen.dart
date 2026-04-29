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

class BecomeTransporterScreen extends ConsumerStatefulWidget {
  const BecomeTransporterScreen({super.key});

  @override
  ConsumerState<BecomeTransporterScreen> createState() => _BecomeTransporterScreenState();
}

class _BecomeTransporterScreenState extends ConsumerState<BecomeTransporterScreen> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;
  String? _error;

  // Champs du formulaire
  final _nameController = TextEditingController();
  String _selectedType = 'MOTO';
  final _capacityWeightController = TextEditingController(text: '50000');
  final _capacityHeightController = TextEditingController(text: '100');
  final _capacityWidthController = TextEditingController(text: '80');
  final _zonesController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _licenseController = TextEditingController();
  final _vehicleInfoController = TextEditingController();

  static const _transporterTypes = [
    ('MOTO', 'Moto', Icons.two_wheeler),
    ('TAXI', 'Taxi', Icons.local_taxi),
    ('VELO', 'Vélo', Icons.pedal_bike),
    ('CARGO', 'Cargo', Icons.local_shipping),
    ('BUS', 'Bus', Icons.directions_bus),
    ('CAMION', 'Camion', Icons.fire_truck),
  ];

  @override
  void dispose() {
    _nameController.dispose();
    _capacityWeightController.dispose();
    _capacityHeightController.dispose();
    _capacityWidthController.dispose();
    _zonesController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _licenseController.dispose();
    _vehicleInfoController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final request = BecomeTransporterRequest(
        name: _nameController.text.trim(),
        type: _selectedType,
        capacityWeightGrams: int.tryParse(_capacityWeightController.text.trim()) ?? 50000,
        capacityHeightCm: int.tryParse(_capacityHeightController.text.trim()) ?? 100,
        capacityWidthCm: int.tryParse(_capacityWidthController.text.trim()) ?? 80,
        zones: _zonesController.text.trim(),
        phoneNumber: _phoneController.text.trim().isNotEmpty
            ? _phoneController.text.trim()
            : null,
        email: _emailController.text.trim().isNotEmpty
            ? _emailController.text.trim()
            : null,
        licenseNumber: _licenseController.text.trim().isNotEmpty
            ? _licenseController.text.trim()
            : null,
        vehicleInfo: _vehicleInfoController.text.trim().isNotEmpty
            ? _vehicleInfoController.text.trim()
            : null,
      );

      final repository = ref.read(logisticsRepositoryProvider);
      await repository.becomeTransporter(request);

      if (mounted) {
        ref.read(authProvider.notifier).completeOnboarding();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Profil transporteur créé avec succès !'),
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
      if (code == 403) return 'Accès refusé. Vous devez avoir le rôle transporteur.';
      if (code == 409) return 'Vous avez déjà un profil transporteur.';
    }
    return 'Erreur lors de la création. Veuillez réessayer.';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Devenir transporteur'),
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
                      AppTheme.accentColor.withValues(alpha: 0.15),
                      AppTheme.accentColor.withValues(alpha: 0.05),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: AppTheme.accentColor.withValues(alpha: 0.3),
                  ),
                ),
                child: const Column(
                  children: [
                    Icon(Icons.local_shipping, size: 48, color: AppTheme.accentColor),
                    SizedBox(height: 12),
                    Text(
                      'Créer votre profil transporteur',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: AppTheme.textLight,
                      ),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Enregistrez votre véhicule pour commencer à livrer des colis',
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

              // Informations véhicule
              FormSection(
                title: 'Informations du véhicule',
                icon: Icons.directions_car,
                children: [
                  FormTextField(
                    controller: _nameController,
                    labelText: 'Nom du transporteur',
                    hintText: 'Ex: Transport Express Douala',
                    prefixIcon: Icons.badge,
                    isRequired: true,
                  ),
                  const SizedBox(height: 16),

                  // Type de véhicule
                  const Text(
                    'Type de véhicule *',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      color: AppTheme.textLight,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _transporterTypes.map((item) {
                      final (type, label, icon) = item;
                      final isSelected = _selectedType == type;
                      return ChoiceChip(
                        selected: isSelected,
                        label: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              icon,
                              size: 18,
                              color: isSelected ? Colors.white : AppTheme.textLightSecondary,
                            ),
                            const SizedBox(width: 6),
                            Text(label),
                          ],
                        ),
                        selectedColor: AppTheme.primaryColor,
                        backgroundColor: AppTheme.surfaceDark,
                        labelStyle: TextStyle(
                          color: isSelected ? Colors.white : AppTheme.textLight,
                          fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                        ),
                        onSelected: (_) => setState(() => _selectedType = type),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 16),

                  FormTextField(
                    controller: _vehicleInfoController,
                    labelText: 'Informations véhicule',
                    hintText: 'Ex: Toyota Hilux 2020, blanche, plaque LT-1234-AB',
                    prefixIcon: Icons.info_outline,
                    maxLines: 2,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _licenseController,
                    labelText: 'Numéro de licence',
                    hintText: 'Ex: LIC-123456',
                    prefixIcon: Icons.credit_card,
                  ),
                ],
              ),

              // Capacités
              FormSection(
                title: 'Capacités de transport',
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
                          hintText: 'Ex: 100',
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
                          hintText: 'Ex: 80',
                          prefixIcon: Icons.straighten,
                          keyboardType: TextInputType.number,
                          isRequired: true,
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              // Zones & Contact
              FormSection(
                title: 'Zones et contact',
                icon: Icons.map,
                children: [
                  FormTextField(
                    controller: _zonesController,
                    labelText: 'Zones desservies',
                    hintText: 'Ex: Douala, Yaoundé, Bafoussam',
                    prefixIcon: Icons.map,
                    isRequired: true,
                    validator: (v) => v?.trim().isEmpty == true ? 'Les zones sont requises' : null,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _phoneController,
                    labelText: 'Numéro de téléphone',
                    hintText: 'Ex: +237 690 000 000',
                    prefixIcon: Icons.phone,
                    keyboardType: TextInputType.phone,
                  ),
                  const SizedBox(height: 16),
                  FormTextField(
                    controller: _emailController,
                    labelText: 'Email',
                    hintText: 'Ex: transport@email.cm',
                    prefixIcon: Icons.email,
                    keyboardType: TextInputType.emailAddress,
                  ),
                ],
              ),

              // Bouton submit
              const SizedBox(height: 8),
              FormSubmitButton(
                onPressed: _submit,
                label: 'Créer mon profil transporteur',
                icon: Icons.local_shipping,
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
