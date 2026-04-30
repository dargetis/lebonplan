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

/// Provider for agency relay points with proper error handling
final agencyRelayPointsProvider = FutureProvider<List<RelayPoint>>((ref) async {
  // Wait for agency to load first
  final agencyAsync = await ref.watch(myAgencyProvider.future);
  if (agencyAsync == null) {
    throw Exception('Aucune agence trouvée');
  }
  
  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getAgencyRelayPoints(agencyAsync.id);
});

/// Statuts disponibles pour les points relais avec couleurs
final List<AppDropdownItem<String>> _statusItems = [
  AppDropdownItem(
    value: RelayPointStatus.active,
    label: 'Actif',
    color: AppTheme.successColor,
  ),
  AppDropdownItem(
    value: RelayPointStatus.maintenance,
    label: 'En maintenance',
    color: AppTheme.warningColor,
  ),
  AppDropdownItem(
    value: RelayPointStatus.full,
    label: 'Plein',
    color: AppTheme.errorColor,
  ),
];

class AgencyRelayPointsScreen extends ConsumerWidget {
  const AgencyRelayPointsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final relayPointsAsync = ref.watch(agencyRelayPointsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Points relais'),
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
      body: relayPointsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorStateWidget(
          message: 'Impossible de charger les points relais',
          onRetry: () {
            ref.invalidate(myAgencyProvider);
            ref.invalidate(agencyRelayPointsProvider);
          },
        ),
        data: (relayPoints) {
          if (relayPoints.isEmpty) {
            return EmptyStateWidget(
              icon: Icons.store_outlined,
              title: 'Aucun point relais',
              subtitle: 'Ajoutez votre premier point relais\npour commencer',
              color: AppTheme.successColor,
            );
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(agencyRelayPointsProvider);
            },
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: relayPoints.length,
              itemBuilder: (context, index) {
                final relayPoint = relayPoints[index];
                return _RelayPointCard(
                  relayPoint: relayPoint,
                  onEdit: () => _showEditDialog(context, ref, relayPoint),
                  onDelete: () => _confirmDelete(context, ref, relayPoint),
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
    _showRelayPointDialog(context, ref, null);
  }

  void _showEditDialog(BuildContext context, WidgetRef ref, RelayPoint relayPoint) {
    _showRelayPointDialog(context, ref, relayPoint);
  }

  void _showRelayPointDialog(BuildContext context, WidgetRef ref, RelayPoint? relayPoint) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => _RelayPointFormSheet(
        relayPoint: relayPoint,
        onSave: (data, status) async {
          try {
            final repository = ref.read(logisticsRepositoryProvider);
            final agency = await ref.read(myAgencyProvider.future);
            if (agency == null) return;

            if (relayPoint == null) {
              await repository.createRelayPoint(agency.id, data);
            } else {
              await repository.updateAgencyRelayPoint(
                agency.id,
                relayPoint.id,
                UpdateRelayPointRequest(
                  representantId: data.representantId,
                  name: data.name,
                  address: data.address,
                  city: data.city,
                  latitude: data.latitude,
                  longitude: data.longitude,
                  capacityWeightGrams: data.capacityWeightGrams,
                  capacityHeightCm: data.capacityHeightCm,
                  capacityWidthCm: data.capacityWidthCm,
                  contactPerson: data.contactPerson,
                  contactPhone: data.contactPhone,
                  contactEmail: data.contactEmail,
                  openingHours: data.openingHours,
                  specialInstructions: data.specialInstructions,
                  status: status,
                ),
              );
            }

            ref.invalidate(agencyRelayPointsProvider);
            if (context.mounted) Navigator.pop(context);
          } catch (e) {
            if (context.mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(ApiErrorHandler.extract(
                    e,
                    fallback: 'Erreur lors de l\'enregistrement du point relais.',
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

  void _confirmDelete(BuildContext context, WidgetRef ref, RelayPoint relayPoint) {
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
          'Voulez-vous vraiment supprimer "${relayPoint.name}" ?',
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

                await repository.deleteAgencyRelayPoint(agency.id, relayPoint.id);
                ref.invalidate(agencyRelayPointsProvider);
                if (context.mounted) Navigator.pop(context);
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(ApiErrorHandler.extract(
                        e,
                        fallback: 'Erreur lors de la suppression du point relais.',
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

/// Formulaire de création/édition de point relais (simplifié pour éviter la lenteur)
class _RelayPointFormSheet extends StatefulWidget {
  const _RelayPointFormSheet({
    required this.relayPoint,
    required this.onSave,
  });

  final RelayPoint? relayPoint;
  final Future<void> Function(CreateRelayPointRequest data, String status) onSave;

  @override
  State<_RelayPointFormSheet> createState() => _RelayPointFormSheetState();
}

class _RelayPointFormSheetState extends State<_RelayPointFormSheet> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;

  // Controllers
  late final TextEditingController _nameController;
  late final TextEditingController _addressController;
  late final TextEditingController _cityController;
  late final TextEditingController _latitudeController;
  late final TextEditingController _longitudeController;
  late final TextEditingController _capacityWeightController;
  late final TextEditingController _capacityHeightController;
  late final TextEditingController _capacityWidthController;
  late final TextEditingController _contactPersonController;
  late final TextEditingController _contactPhoneController;
  late final TextEditingController _contactEmailController;
  late final TextEditingController _openingHoursController;
  late final TextEditingController _specialInstructionsController;

  String _selectedStatus = RelayPointStatus.active;
  User? _selectedRepresentant;
  String? _initialRepresentantId;

  @override
  void initState() {
    super.initState();
    final rp = widget.relayPoint;
    _nameController = TextEditingController(text: rp?.name ?? '');
    _addressController = TextEditingController(text: rp?.address ?? '');
    _cityController = TextEditingController(text: rp?.city ?? '');
    _latitudeController = TextEditingController(text: rp?.latitude?.toString() ?? '');
    _longitudeController = TextEditingController(text: rp?.longitude?.toString() ?? '');
    _capacityWeightController = TextEditingController(text: rp?.capacityWeightGrams.toString() ?? '');
    _capacityHeightController = TextEditingController(text: rp?.capacityHeightCm.toString() ?? '');
    _capacityWidthController = TextEditingController(text: rp?.capacityWidthCm.toString() ?? '');
    _contactPersonController = TextEditingController(text: rp?.contactPerson ?? '');
    _contactPhoneController = TextEditingController(text: rp?.contactPhone ?? '');
    _contactEmailController = TextEditingController(text: rp?.contactEmail ?? '');
    _openingHoursController = TextEditingController(text: rp?.openingHours ?? '');
    _specialInstructionsController = TextEditingController(text: rp?.specialInstructions ?? '');
    _selectedStatus = RelayPointStatus.editableValues.contains(rp?.status)
        ? rp!.status
        : RelayPointStatus.active;
    _initialRepresentantId = rp?.representantId;
  }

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

    final data = CreateRelayPointRequest(
      representantId: representantId,
      name: _nameController.text.trim(),
      address: _addressController.text.trim(),
      city: _cityController.text.trim(),
      latitude: double.parse(_latitudeController.text.trim()),
      longitude: double.parse(_longitudeController.text.trim()),
      capacityWeightGrams: int.tryParse(_capacityWeightController.text) ?? 0,
      capacityHeightCm: int.tryParse(_capacityHeightController.text) ?? 0,
      capacityWidthCm: int.tryParse(_capacityWidthController.text) ?? 0,
      contactPerson: _contactPersonController.text.trim().isNotEmpty ? _contactPersonController.text.trim() : null,
      contactPhone: _contactPhoneController.text.trim(),
      contactEmail: _contactEmailController.text.trim().isNotEmpty ? _contactEmailController.text.trim() : null,
      openingHours: _openingHoursController.text.trim().isNotEmpty ? _openingHoursController.text.trim() : null,
      specialInstructions: _specialInstructionsController.text.trim().isNotEmpty ? _specialInstructionsController.text.trim() : null,
    );

    await widget.onSave(data, _selectedStatus);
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
                    color: AppTheme.successColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.store, color: AppTheme.successColor, size: 24),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.relayPoint == null ? 'Nouveau point relais' : 'Modifier',
                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.textLight),
                      ),
                      if (widget.relayPoint != null)
                        Text(
                          widget.relayPoint!.name,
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
                        hintText: 'Ex: Point Relais Akwa',
                        prefixIcon: Icons.store_outlined,
                        isRequired: true,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      UserSearchField(
                        labelText: 'Représentant',
                        hintText: 'Rechercher par email ou username...',
                        helperText: 'L\'utilisateur doit avoir le rôle "relay_point_representative"',
                        roleFilter: 'relay_point_representative',
                        isRequired: true,
                        initialUserId: _initialRepresentantId,
                        onSelected: (user) => setState(() => _selectedRepresentant = user),
                      ),
                    ],
                  ),

                  // Section: Adresse
                  FormSection(
                    title: 'Adresse',
                    icon: Icons.location_on_outlined,
                    children: [
                      FormTextField(
                        controller: _addressController,
                        labelText: 'Adresse',
                        hintText: 'Ex: 123 Rue de la Liberté',
                        prefixIcon: Icons.home_outlined,
                        maxLines: 2,
                        isRequired: true,
                      ),
                      const SizedBox(height: 16),
                      FormTextField(
                        controller: _cityController,
                        labelText: 'Ville',
                        hintText: 'Ex: Douala',
                        prefixIcon: Icons.location_city_outlined,
                        isRequired: true,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: FormTextField(
                              controller: _latitudeController,
                              labelText: 'Latitude',
                              hintText: 'Ex: 4.0511',
                              keyboardType: const TextInputType.numberWithOptions(decimal: true),
                              isRequired: true,
                              validator: (v) {
                                if (v?.trim().isEmpty == true) return 'Requis';
                                final value = double.tryParse(v!.trim());
                                if (value == null || value < -90 || value > 90) {
                                  return 'Invalide';
                                }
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
                              keyboardType: const TextInputType.numberWithOptions(decimal: true),
                              isRequired: true,
                              validator: (v) {
                                if (v?.trim().isEmpty == true) return 'Requis';
                                final value = double.tryParse(v!.trim());
                                if (value == null || value < -180 || value > 180) {
                                  return 'Invalide';
                                }
                                return null;
                              },
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  // Section: Capacité et Statut
                  FormSection(
                    title: 'Capacité et Statut',
                    icon: Icons.straighten,
                    children: [
                      FormTextField(
                        controller: _capacityWeightController,
                        labelText: 'Capacité poids (g)',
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
                              labelText: 'Hauteur (cm)',
                              hintText: 'Ex: 100',
                              keyboardType: TextInputType.number,
                              isRequired: true,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: FormTextField(
                              controller: _capacityWidthController,
                              labelText: 'Largeur (cm)',
                              hintText: 'Ex: 100',
                              keyboardType: TextInputType.number,
                              isRequired: true,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      AppDropdownField<String>(
                        value: _selectedStatus,
                        labelText: 'Statut',
                        hintText: 'Sélectionner un statut',
                        isRequired: true,
                        items: _statusItems,
                        onChanged: (v) =>
                            setState(() => _selectedStatus = v ?? RelayPointStatus.active),
                      ),
                    ],
                  ),

                  // Section: Contact
                  FormSection(
                    title: 'Contact',
                    icon: Icons.contact_phone_outlined,
                    children: [
                      FormTextField(
                        controller: _contactPersonController,
                        labelText: 'Nom du contact',
                        hintText: 'Ex: Jean Dupont',
                        prefixIcon: Icons.person_outline,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: FormTextField(
                              controller: _contactPhoneController,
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
                              controller: _contactEmailController,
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

                  // Section: Informations supplémentaires
                  FormSection(
                    title: 'Informations supplémentaires',
                    icon: Icons.more_horiz,
                    children: [
                      FormTextField(
                        controller: _openingHoursController,
                        labelText: 'Horaires d\'ouverture',
                        hintText: 'Ex: Lun-Ven: 8h-18h, Sam: 8h-13h',
                        prefixIcon: Icons.schedule_outlined,
                      ),
                      const SizedBox(height: 16),
                      FormTextField(
                        controller: _specialInstructionsController,
                        labelText: 'Instructions spéciales',
                        hintText: 'Ex: Sonner au portail, parking disponible...',
                        prefixIcon: Icons.notes_outlined,
                        maxLines: 3,
                      ),
                    ],
                  ),

                  // Submit button
                  const SizedBox(height: 8),
                  FormSubmitButton(
                    onPressed: _submit,
                    label: widget.relayPoint == null ? 'Ajouter le point relais' : 'Enregistrer',
                    isLoading: _isLoading,
                    icon: widget.relayPoint == null ? Icons.add : Icons.save,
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

class _RelayPointCard extends StatelessWidget {
  const _RelayPointCard({
    required this.relayPoint,
    required this.onEdit,
    required this.onDelete,
  });

  final RelayPoint relayPoint;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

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
                    color: AppTheme.successColor.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.store, color: AppTheme.successColor),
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
                          fontSize: 16,
                          color: AppTheme.textLight,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        relayPoint.city ?? relayPoint.address,
                        style: const TextStyle(color: AppTheme.textLightSecondary, fontSize: 13),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _StatusBadge(status: relayPoint.status),
                    if (relayPoint.kycStatus != null) ...[
                      const SizedBox(height: 4),
                      KycStatusBadge(status: relayPoint.kycStatus, compact: true),
                    ],
                  ],
                ),
                const SizedBox(width: 4),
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
            // Address
            Row(
              children: [
                const Icon(Icons.location_on, size: 16, color: AppTheme.textLightSecondary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    relayPoint.address,
                    style: const TextStyle(fontSize: 13, color: AppTheme.textLightSecondary),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            // Capacity
            Wrap(
              spacing: 12,
              runSpacing: 8,
              children: [
                _DetailChip(icon: Icons.scale, label: '${(relayPoint.capacityWeightGrams / 1000).toStringAsFixed(1)} kg'),
                _DetailChip(icon: Icons.straighten, label: '${relayPoint.capacityHeightCm}x${relayPoint.capacityWidthCm}cm'),
                if (relayPoint.openingHours != null)
                  _DetailChip(icon: Icons.schedule, label: relayPoint.openingHours!),
              ],
            ),
            if (relayPoint.contactPerson != null || relayPoint.contactPhone != null) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  if (relayPoint.contactPerson != null) ...[
                    const Icon(Icons.person, size: 14, color: AppTheme.textLightSecondary),
                    const SizedBox(width: 4),
                    Text(
                      relayPoint.contactPerson!,
                      style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
                    ),
                    const SizedBox(width: 16),
                  ],
                  if (relayPoint.contactPhone != null) ...[
                    const Icon(Icons.phone, size: 14, color: AppTheme.textLightSecondary),
                    const SizedBox(width: 4),
                    Text(
                      relayPoint.contactPhone!,
                      style: const TextStyle(fontSize: 12, color: AppTheme.textLightSecondary),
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

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.status});
  final String status;

  @override
  Widget build(BuildContext context) {
    Color color;
    String label;
    switch (status) {
      case RelayPointStatus.active:
        color = AppTheme.successColor;
        label = 'Actif';
        break;
      case RelayPointStatus.inactive:
        color = AppTheme.textLightSecondary;
        label = 'Inactif';
        break;
      case RelayPointStatus.maintenance:
        color = AppTheme.warningColor;
        label = 'Maintenance';
        break;
      case RelayPointStatus.full:
        color = AppTheme.errorColor;
        label = 'Plein';
        break;
      default:
        color = AppTheme.textLightSecondary;
        label = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(
              color: color,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w500),
          ),
        ],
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
