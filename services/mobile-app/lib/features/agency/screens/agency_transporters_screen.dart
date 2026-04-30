import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/api_error_handler.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';
import '../../../app/widgets/user_search_field.dart';
import '../../../app/widgets/app_dropdown_field.dart';
import '../../../app/widgets/form_bottom_sheet.dart';
import '../../../app/widgets/app_scaffold.dart';
import '../../../app/widgets/app_drawer.dart';
import '../../../app/widgets/kyc_status_badge.dart';
import 'my_agency_screen.dart';

/// Provider for agency transporters with proper error handling
final agencyTransportersProvider = FutureProvider<List<Transporter>>((ref) async {
  // Wait for agency to load first
  final agency = await ref.watch(myAgencyProvider.future);
  if (agency == null) {
    throw Exception('Aucune agence trouvée');
  }

  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getAgencyTransporters(agency.id);
});

/// Types de transporteurs disponibles avec icônes
final List<AppDropdownItem<String>> _transporterTypeItems = [
  AppDropdownItem(value: 'TAXI', label: 'Taxi', icon: Icons.local_taxi),
  AppDropdownItem(value: 'MOTO', label: 'Moto', icon: Icons.two_wheeler),
  AppDropdownItem(value: 'VELO', label: 'Vélo', icon: Icons.pedal_bike),
  AppDropdownItem(value: 'CARGO', label: 'Cargo', icon: Icons.inventory_2),
  AppDropdownItem(value: 'BUS', label: 'Bus', icon: Icons.directions_bus),
  AppDropdownItem(value: 'CAMION', label: 'Camion', icon: Icons.local_shipping),
];

class AgencyTransportersScreen extends ConsumerWidget {
  const AgencyTransportersScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final transportersAsync = ref.watch(agencyTransportersProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Transporteurs'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (Navigator.canPop(context)) {
              Navigator.pop(context);
            } else {
              context.go(AppRoutes.myAgency);
            }
          },
        ),
      ),
      drawer: const AppDrawer(),
      body: transportersAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorStateWidget(
          message: 'Impossible de charger les transporteurs',
          onRetry: () {
            ref.invalidate(myAgencyProvider);
            ref.invalidate(agencyTransportersProvider);
          },
        ),
        data: (transporters) {
          if (transporters.isEmpty) {
            return EmptyStateWidget(
              icon: Icons.local_shipping_outlined,
              title: 'Aucun transporteur',
              subtitle: 'Ajoutez votre premier transporteur\npour commencer',
              color: AppTheme.primaryLight,
            );
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(agencyTransportersProvider);
            },
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: transporters.length,
              itemBuilder: (context, index) {
                final transporter = transporters[index];
                return _TransporterCard(
                  transporter: transporter,
                  onEdit: () => _showEditDialog(context, ref, transporter),
                  onDelete: () => _confirmDelete(context, ref, transporter),
                );
              },
            ),
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddDialog(context, ref),
        icon: const Icon(Icons.add),
        label: const Text('Ajouter'),
      ),
    );
  }

  void _showAddDialog(BuildContext context, WidgetRef ref) {
    _showTransporterDialog(context, ref, null);
  }

  void _showEditDialog(BuildContext context, WidgetRef ref, Transporter transporter) {
    _showTransporterDialog(context, ref, transporter);
  }

  void _showTransporterDialog(BuildContext context, WidgetRef ref, Transporter? transporter) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => _TransporterFormSheet(
        transporter: transporter,
        onSave: (data) async {
          try {
            final repository = ref.read(logisticsRepositoryProvider);
            final agency = await ref.read(myAgencyProvider.future);
            if (agency == null) return;

            if (transporter == null) {
              await repository.createTransporter(agency.id, data);
            } else {
              await repository.updateAgencyTransporter(
                agency.id,
                transporter.id,
                UpdateTransporterRequest(
                  representantId: data.representantId,
                  name: data.name,
                  type: data.type,
                  capacityWeightGrams: data.capacityWeightGrams,
                  capacityHeightCm: data.capacityHeightCm,
                  capacityWidthCm: data.capacityWidthCm,
                  zones: data.zones,
                  phoneNumber: data.phoneNumber,
                  email: data.email,
                  licenseNumber: data.licenseNumber,
                  vehicleInfo: data.vehicleInfo,
                ),
              );
            }

            ref.invalidate(agencyTransportersProvider);
            if (context.mounted) Navigator.pop(context);
          } catch (e) {
            if (context.mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(ApiErrorHandler.extract(
                    e,
                    fallback: 'Erreur lors de l\'enregistrement du transporteur.',
                  )),
                  backgroundColor: AppTheme.errorColor,
                ),
              );
            }
          }
        },
      ),
    );
  }

  void _confirmDelete(BuildContext context, WidgetRef ref, Transporter transporter) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: AppTheme.errorColor.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.delete_outline, color: AppTheme.errorColor, size: 20),
            ),
            const SizedBox(width: 12),
            const Text('Supprimer', style: TextStyle(color: AppTheme.textLight)),
          ],
        ),
        content: Text(
          'Voulez-vous vraiment supprimer "${transporter.name}" ?',
          style: const TextStyle(color: AppTheme.textLightSecondary),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.errorColor),
            onPressed: () async {
              try {
                final repository = ref.read(logisticsRepositoryProvider);
                final agency = await ref.read(myAgencyProvider.future);
                if (agency == null) return;

                await repository.deleteAgencyTransporter(agency.id, transporter.id);
                ref.invalidate(agencyTransportersProvider);
                if (context.mounted) Navigator.pop(context);
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(ApiErrorHandler.extract(
                        e,
                        fallback: 'Erreur lors de la suppression du transporteur.',
                      )),
                      backgroundColor: AppTheme.errorColor,
                    ),
                  );
                }
              }
            },
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );
  }
}

/// Formulaire de création/édition de transporteur (simplifié pour éviter la lenteur)
class _TransporterFormSheet extends StatefulWidget {
  const _TransporterFormSheet({
    required this.transporter,
    required this.onSave,
  });

  final Transporter? transporter;
  final Future<void> Function(CreateTransporterRequest data) onSave;

  @override
  State<_TransporterFormSheet> createState() => _TransporterFormSheetState();
}

class _TransporterFormSheetState extends State<_TransporterFormSheet> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;

  // Controllers
  late final TextEditingController _nameController;
  late final TextEditingController _capacityWeightController;
  late final TextEditingController _capacityHeightController;
  late final TextEditingController _capacityWidthController;
  late final TextEditingController _zonesController;
  late final TextEditingController _phoneController;
  late final TextEditingController _emailController;
  late final TextEditingController _licenseController;
  late final TextEditingController _vehicleInfoController;

  String _selectedType = 'TAXI';
  User? _selectedRepresentant;
  String? _initialRepresentantId;

  @override
  void initState() {
    super.initState();
    final t = widget.transporter;
    _nameController = TextEditingController(text: t?.name ?? '');
    _capacityWeightController = TextEditingController(text: t?.capacityWeightGrams.toString() ?? '');
    _capacityHeightController = TextEditingController(text: t?.capacityHeightCm?.toString() ?? '');
    _capacityWidthController = TextEditingController(text: t?.capacityWidthCm?.toString() ?? '');
    _zonesController = TextEditingController(text: formatTransporterZones(t?.zones));
    _phoneController = TextEditingController(text: t?.phoneNumber ?? '');
    _emailController = TextEditingController(text: t?.email ?? '');
    _licenseController = TextEditingController(text: t?.licenseNumber ?? '');
    _vehicleInfoController = TextEditingController(text: t?.vehicleInfo ?? '');
    _selectedType = t?.type ?? 'TAXI';
    _initialRepresentantId = t?.representantId;
  }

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

    final representantId = _selectedRepresentant?.id.toString() ?? _initialRepresentantId;
    if (representantId == null || representantId.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Veuillez sélectionner un représentant'),
          backgroundColor: AppTheme.errorColor,
        ),
      );
      return;
    }

    setState(() => _isLoading = true);

    final data = CreateTransporterRequest(
      representantId: representantId,
      name: _nameController.text.trim(),
      type: _selectedType,
      capacityWeightGrams: int.tryParse(_capacityWeightController.text) ?? 0,
      capacityHeightCm: int.tryParse(_capacityHeightController.text) ?? 0,
      capacityWidthCm: int.tryParse(_capacityWidthController.text) ?? 0,
      zones: parseTransporterZonesInput(_zonesController.text.trim()),
      phoneNumber: _phoneController.text.trim(),
      email: _emailController.text.trim().isNotEmpty ? _emailController.text.trim() : null,
      licenseNumber: _licenseController.text.trim().isNotEmpty ? _licenseController.text.trim() : null,
      vehicleInfo: _vehicleInfoController.text.trim().isNotEmpty ? _vehicleInfoController.text.trim() : null,
    );

    await widget.onSave(data);
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.92,
      ),
      decoration: const BoxDecoration(
        color: AppTheme.surfaceDark,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle bar
          Container(
            margin: const EdgeInsets.only(top: 12),
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: AppTheme.dividerDark,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          // Header
          Container(
            padding: const EdgeInsets.fromLTRB(24, 16, 16, 16),
            decoration: const BoxDecoration(
              border: Border(bottom: BorderSide(color: AppTheme.dividerDark)),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: AppTheme.primaryColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.local_shipping, color: AppTheme.primaryLight, size: 24),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.transporter == null ? 'Nouveau transporteur' : 'Modifier',
                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.textLight),
                      ),
                      if (widget.transporter != null)
                        Text(
                          widget.transporter!.name,
                          style: const TextStyle(fontSize: 14, color: AppTheme.textLightSecondary),
                        ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close, color: AppTheme.textLightSecondary),
                ),
              ],
            ),
          ),
          // Form - use Expanded with ListView for better keyboard handling
          Expanded(
            child: Form(
              key: _formKey,
              child: ListView(
                padding: const EdgeInsets.all(24),
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                children: [
                  // Section: Informations de base
                  FormSection(
                    title: 'Informations de base',
                    icon: Icons.info_outline,
                    children: [
                      FormTextField(
                        controller: _nameController,
                        labelText: 'Nom',
                        hintText: 'Ex: Taxi Express Douala',
                        prefixIcon: Icons.badge_outlined,
                        isRequired: true,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      AppDropdownField<String>(
                        value: _selectedType,
                        labelText: 'Type de véhicule',
                        hintText: 'Sélectionner un type',
                        isRequired: true,
                        items: _transporterTypeItems,
                        onChanged: (v) => setState(() => _selectedType = v ?? 'TAXI'),
                      ),
                      const SizedBox(height: 16),
                      UserSearchField(
                        labelText: 'Représentant',
                        hintText: 'Rechercher par email ou username...',
                        helperText: 'L\'utilisateur doit avoir le rôle "transporter"',
                        roleFilter: 'transporter',
                        isRequired: true,
                        initialUserId: _initialRepresentantId,
                        onSelected: (user) => setState(() => _selectedRepresentant = user),
                      ),
                    ],
                  ),

                  // Section: Capacité
                  FormSection(
                    title: 'Capacité',
                    icon: Icons.straighten,
                    children: [
                      FormTextField(
                        controller: _capacityWeightController,
                        labelText: 'Poids max (g)',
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
                              keyboardType: TextInputType.number,
                              isRequired: true,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: FormTextField(
                              controller: _capacityWidthController,
                              labelText: 'Largeur max (cm)',
                              hintText: 'Ex: 100',
                              keyboardType: TextInputType.number,
                              isRequired: true,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      FormTextField(
                        controller: _zonesController,
                        labelText: 'Zones desservies',
                        hintText: 'Ex: cm:douala, cm:yaounde',
                        prefixIcon: Icons.location_on_outlined,
                        maxLines: 2,
                        isRequired: true,
                      ),
                    ],
                  ),

                  // Section: Contact
                  FormSection(
                    title: 'Contact',
                    icon: Icons.contact_phone_outlined,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: FormTextField(
                              controller: _phoneController,
                              labelText: 'Téléphone',
                              hintText: '+237 6XX XXX XXX',
                              prefixIcon: Icons.phone_outlined,
                              keyboardType: TextInputType.phone,
                              isRequired: true,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: FormTextField(
                              controller: _emailController,
                              labelText: 'Email',
                              hintText: 'contact@example.com',
                              prefixIcon: Icons.email_outlined,
                              keyboardType: TextInputType.emailAddress,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  // Section: Véhicule
                  FormSection(
                    title: 'Informations véhicule',
                    icon: Icons.directions_car_outlined,
                    children: [
                      FormTextField(
                        controller: _licenseController,
                        labelText: 'Numéro de licence',
                        hintText: 'Ex: LIC-2025-001',
                        prefixIcon: Icons.credit_card_outlined,
                      ),
                      const SizedBox(height: 16),
                      FormTextField(
                        controller: _vehicleInfoController,
                        labelText: 'Informations véhicule',
                        hintText: 'Ex: Toyota Hiace 2020, Plaque CE 123 AA',
                        prefixIcon: Icons.description_outlined,
                        maxLines: 2,
                      ),
                    ],
                  ),

                  // Submit button
                  const SizedBox(height: 8),
                  FormSubmitButton(
                    onPressed: _submit,
                    label: widget.transporter == null ? 'Ajouter le transporteur' : 'Enregistrer',
                    isLoading: _isLoading,
                    icon: widget.transporter == null ? Icons.add : Icons.save,
                  ),
                  const SizedBox(height: 32),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _TransporterCard extends StatelessWidget {
  const _TransporterCard({
    required this.transporter,
    required this.onEdit,
    required this.onDelete,
  });

  final Transporter transporter;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  IconData _getTypeIcon(String type) {
    switch (type) {
      case 'TAXI':
        return Icons.local_taxi;
      case 'MOTO':
        return Icons.two_wheeler;
      case 'VELO':
        return Icons.pedal_bike;
      case 'CARGO':
        return Icons.inventory_2;
      case 'BUS':
        return Icons.directions_bus;
      case 'CAMION':
        return Icons.local_shipping;
      default:
        return Icons.local_shipping;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: AppTheme.primaryColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(_getTypeIcon(transporter.type), color: AppTheme.primaryLight),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        transporter.name,
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          fontSize: 16,
                          color: AppTheme.textLight,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              color: AppTheme.infoColor.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              transporter.type,
                              style: const TextStyle(
                                color: AppTheme.infoColor,
                                fontSize: 11,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                          if (transporter.kycStatus != null)
                            KycStatusBadge(status: transporter.kycStatus, compact: true),
                        ],
                      ),
                    ],
                  ),
                ),
                PopupMenuButton(
                  icon: const Icon(Icons.more_vert, color: AppTheme.textLightSecondary),
                  color: AppTheme.surfaceDark,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  itemBuilder: (context) => [
                    PopupMenuItem(
                      value: 'edit',
                      child: Row(
                        children: [
                          const Icon(Icons.edit_outlined, size: 20, color: AppTheme.textLight),
                          const SizedBox(width: 12),
                          const Text('Modifier', style: TextStyle(color: AppTheme.textLight)),
                        ],
                      ),
                    ),
                    PopupMenuItem(
                      value: 'delete',
                      child: Row(
                        children: [
                          const Icon(Icons.delete_outline, size: 20, color: AppTheme.errorColor),
                          const SizedBox(width: 12),
                          const Text('Supprimer', style: TextStyle(color: AppTheme.errorColor)),
                        ],
                      ),
                    ),
                  ],
                  onSelected: (value) {
                    if (value == 'edit') onEdit();
                    if (value == 'delete') onDelete();
                  },
                ),
              ],
            ),
            const Divider(height: 24, color: AppTheme.dividerDark),
            // Details
            Wrap(
              spacing: 12,
              runSpacing: 8,
              children: [
                _DetailChip(icon: Icons.scale, label: '${transporter.capacityWeightGrams}g'),
                _DetailChip(
                  icon: Icons.straighten,
                  label: '${transporter.capacityHeightCm ?? '-'}x${transporter.capacityWidthCm ?? '-'}cm',
                ),
                if (transporter.zones != null && transporter.zones!.isNotEmpty)
                  _DetailChip(
                    icon: Icons.location_on,
                    label: formatTransporterZones(transporter.zones),
                  ),
              ],
            ),
            if (transporter.phoneNumber != null || transporter.email != null) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  if (transporter.phoneNumber != null) ...[
                    const Icon(Icons.phone, size: 14, color: AppTheme.textLightSecondary),
                    const SizedBox(width: 4),
                    Text(
                      transporter.phoneNumber!,
                      style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
                    ),
                    const SizedBox(width: 16),
                  ],
                  if (transporter.email != null) ...[
                    const Icon(Icons.email, size: 14, color: AppTheme.textLightSecondary),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        transporter.email!,
                        style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _DetailChip extends StatelessWidget {
  const _DetailChip({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: AppTheme.primaryColor.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppTheme.textLightSecondary),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label,
              style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
