import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import 'my_agency_screen.dart';

/// Provider for agency relay points
final agencyRelayPointsProvider = FutureProvider<List<RelayPoint>>((ref) async {
  final agencyAsync = ref.watch(myAgencyProvider);
  final agency = agencyAsync.valueOrNull;
  if (agency == null) return [];

  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getAgencyRelayPoints(agency.id);
});

/// Statuts disponibles pour les points relais
const List<String> _relayPointStatuses = ['active', 'maintenance', 'full'];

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
          onPressed: () => context.pop(),
        ),
      ),
      body: relayPointsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
              const SizedBox(height: 16),
              const Text('Erreur de chargement'),
              ElevatedButton(
                onPressed: () => ref.invalidate(agencyRelayPointsProvider),
                child: const Text('Réessayer'),
              ),
            ],
          ),
        ),
        data: (relayPoints) {
          if (relayPoints.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.store_outlined, size: 64, color: AppTheme.textSecondary),
                  const SizedBox(height: 16),
                  Text(
                    'Aucun point relais',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: AppTheme.textSecondary,
                        ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Ajoutez votre premier point relais',
                    style: TextStyle(color: AppTheme.textSecondary),
                  ),
                ],
              ),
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
        onSave: (data) async {
          try {
            final repository = ref.read(logisticsRepositoryProvider);
            final agencyAsync = ref.read(myAgencyProvider);
            final agency = agencyAsync.valueOrNull;
            if (agency == null) return;

            if (relayPoint == null) {
              await repository.createRelayPoint(agency.id, data);
            } else {
              await repository.updateRelayPoint(agency.id, relayPoint.id, data.toJson());
            }

            ref.invalidate(agencyRelayPointsProvider);
            if (context.mounted) Navigator.pop(context);
          } catch (e) {
            if (context.mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('Erreur: ${e.toString()}'),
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
        title: const Text('Supprimer'),
        content: Text('Voulez-vous vraiment supprimer "${relayPoint.name}" ?'),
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
                final agencyAsync = ref.read(myAgencyProvider);
                final agency = agencyAsync.valueOrNull;
                if (agency == null) return;

                await repository.deleteRelayPoint(agency.id, relayPoint.id);
                ref.invalidate(agencyRelayPointsProvider);
                if (context.mounted) Navigator.pop(context);
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Erreur lors de la suppression'),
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

/// Formulaire de création/édition de point relais
class _RelayPointFormSheet extends StatefulWidget {
  const _RelayPointFormSheet({
    required this.relayPoint,
    required this.onSave,
  });

  final RelayPoint? relayPoint;
  final Future<void> Function(CreateRelayPointRequest data) onSave;

  @override
  State<_RelayPointFormSheet> createState() => _RelayPointFormSheetState();
}

class _RelayPointFormSheetState extends State<_RelayPointFormSheet> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;

  // Controllers
  late final TextEditingController _nameController;
  late final TextEditingController _representantIdController;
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

  String _selectedStatus = 'active';

  @override
  void initState() {
    super.initState();
    final rp = widget.relayPoint;
    _nameController = TextEditingController(text: rp?.name ?? '');
    _representantIdController = TextEditingController(text: rp?.representantId ?? '');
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
    _selectedStatus = rp?.status ?? 'active';
  }

  @override
  void dispose() {
    _nameController.dispose();
    _representantIdController.dispose();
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

    setState(() => _isLoading = true);

    final data = CreateRelayPointRequest(
      representantId: _representantIdController.text.trim(),
      name: _nameController.text.trim(),
      address: _addressController.text.trim(),
      city: _cityController.text.trim().isNotEmpty ? _cityController.text.trim() : null,
      latitude: double.tryParse(_latitudeController.text),
      longitude: double.tryParse(_longitudeController.text),
      capacityWeightGrams: int.tryParse(_capacityWeightController.text) ?? 0,
      capacityHeightCm: int.tryParse(_capacityHeightController.text) ?? 0,
      capacityWidthCm: int.tryParse(_capacityWidthController.text) ?? 0,
      contactPerson: _contactPersonController.text.trim().isNotEmpty ? _contactPersonController.text.trim() : null,
      contactPhone: _contactPhoneController.text.trim().isNotEmpty ? _contactPhoneController.text.trim() : null,
      contactEmail: _contactEmailController.text.trim().isNotEmpty ? _contactEmailController.text.trim() : null,
      status: _selectedStatus,
      openingHours: _openingHoursController.text.trim().isNotEmpty ? _openingHoursController.text.trim() : null,
      specialInstructions: _specialInstructionsController.text.trim().isNotEmpty ? _specialInstructionsController.text.trim() : null,
    );

    await widget.onSave(data);
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: DraggableScrollableSheet(
        initialChildSize: 0.9,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        expand: false,
        builder: (context, scrollController) {
          return Column(
            children: [
              // Handle bar
              Container(
                margin: const EdgeInsets.symmetric(vertical: 12),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey[300],
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              // Title
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    Text(
                      widget.relayPoint == null ? 'Ajouter un point relais' : 'Modifier le point relais',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const Spacer(),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ],
                ),
              ),
              const Divider(),
              // Form
              Expanded(
                child: Form(
                  key: _formKey,
                  child: ListView(
                    controller: scrollController,
                    padding: const EdgeInsets.all(16),
                    children: [
                      // Section: Informations de base
                      _SectionHeader(title: 'Informations de base'),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _nameController,
                        decoration: const InputDecoration(
                          labelText: 'Nom *',
                          hintText: 'Ex: Point Relais Akwa',
                        ),
                        validator: (v) => v?.trim().isEmpty == true ? 'Nom requis' : null,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _representantIdController,
                        decoration: const InputDecoration(
                          labelText: 'ID du représentant *',
                          hintText: 'ID de l\'utilisateur responsable',
                          helperText: 'L\'utilisateur doit avoir le rôle "relay_point_representative"',
                        ),
                        validator: (v) => v?.trim().isEmpty == true ? 'ID requis' : null,
                      ),

                      const SizedBox(height: 24),
                      // Section: Adresse
                      _SectionHeader(title: 'Adresse'),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _addressController,
                        decoration: const InputDecoration(
                          labelText: 'Adresse *',
                          hintText: 'Ex: 123 Rue de la Liberté',
                        ),
                        validator: (v) => v?.trim().isEmpty == true ? 'Adresse requise' : null,
                        maxLines: 2,
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _cityController,
                        decoration: const InputDecoration(
                          labelText: 'Ville *',
                          hintText: 'Ex: Douala',
                        ),
                        validator: (v) => v?.trim().isEmpty == true ? 'Ville requise' : null,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _latitudeController,
                              decoration: const InputDecoration(
                                labelText: 'Latitude',
                                hintText: 'Ex: 4.0511',
                              ),
                              keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: TextFormField(
                              controller: _longitudeController,
                              decoration: const InputDecoration(
                                labelText: 'Longitude',
                                hintText: 'Ex: 9.7679',
                              ),
                              keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 24),
                      // Section: Capacité et Statut
                      _SectionHeader(title: 'Capacité et Statut'),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _capacityWeightController,
                        decoration: const InputDecoration(
                          labelText: 'Capacité poids (g) *',
                          hintText: 'Ex: 50000',
                        ),
                        keyboardType: TextInputType.number,
                        validator: (v) => v?.trim().isEmpty == true ? 'Requis' : null,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _capacityHeightController,
                              decoration: const InputDecoration(
                                labelText: 'Hauteur (cm) *',
                                hintText: 'Ex: 100',
                              ),
                              keyboardType: TextInputType.number,
                              validator: (v) => v?.trim().isEmpty == true ? 'Requis' : null,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: TextFormField(
                              controller: _capacityWidthController,
                              decoration: const InputDecoration(
                                labelText: 'Largeur (cm) *',
                                hintText: 'Ex: 100',
                              ),
                              keyboardType: TextInputType.number,
                              validator: (v) => v?.trim().isEmpty == true ? 'Requis' : null,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      DropdownButtonFormField<String>(
                        value: _selectedStatus,
                        decoration: const InputDecoration(
                          labelText: 'Statut *',
                        ),
                        items: _relayPointStatuses.map((s) {
                          String label;
                          Color color;
                          switch (s) {
                            case 'active':
                              label = 'Actif';
                              color = AppTheme.successColor;
                              break;
                            case 'maintenance':
                              label = 'En maintenance';
                              color = AppTheme.warningColor;
                              break;
                            case 'full':
                              label = 'Plein';
                              color = AppTheme.errorColor;
                              break;
                            default:
                              label = s;
                              color = AppTheme.textSecondary;
                          }
                          return DropdownMenuItem(
                            value: s,
                            child: Row(
                              children: [
                                Container(
                                  width: 8,
                                  height: 8,
                                  decoration: BoxDecoration(color: color, shape: BoxShape.circle),
                                ),
                                const SizedBox(width: 8),
                                Text(label),
                              ],
                            ),
                          );
                        }).toList(),
                        onChanged: (v) => setState(() => _selectedStatus = v ?? 'active'),
                      ),

                      const SizedBox(height: 24),
                      // Section: Contact
                      _SectionHeader(title: 'Contact'),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _contactPersonController,
                        decoration: const InputDecoration(
                          labelText: 'Nom du contact',
                          hintText: 'Ex: Jean Dupont',
                        ),
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _contactPhoneController,
                              decoration: const InputDecoration(
                                labelText: 'Téléphone',
                                hintText: '+237 6XX XXX XXX',
                              ),
                              keyboardType: TextInputType.phone,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: TextFormField(
                              controller: _contactEmailController,
                              decoration: const InputDecoration(
                                labelText: 'Email',
                                hintText: 'contact@example.com',
                              ),
                              keyboardType: TextInputType.emailAddress,
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 24),
                      // Section: Informations supplémentaires
                      _SectionHeader(title: 'Informations supplémentaires'),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _openingHoursController,
                        decoration: const InputDecoration(
                          labelText: 'Horaires d\'ouverture',
                          hintText: 'Ex: Lun-Ven: 8h-18h, Sam: 8h-13h',
                        ),
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _specialInstructionsController,
                        decoration: const InputDecoration(
                          labelText: 'Instructions spéciales',
                          hintText: 'Ex: Sonner au portail, parking disponible...',
                        ),
                        maxLines: 3,
                      ),

                      const SizedBox(height: 32),
                      // Submit button
                      ElevatedButton(
                        onPressed: _isLoading ? null : _submit,
                        style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                        child: _isLoading
                            ? const SizedBox(
                                height: 20,
                                width: 20,
                                child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                              )
                            : Text(widget.relayPoint == null ? 'Ajouter' : 'Modifier'),
                      ),
                      const SizedBox(height: 32),
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title});
  final String title;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: AppTheme.dividerColor)),
      ),
      child: Text(
        title,
        style: Theme.of(context).textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w600,
              color: AppTheme.primaryColor,
            ),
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
                    color: AppTheme.successColor.withValues(alpha: 0.1),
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
                        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        relayPoint.city ?? relayPoint.address,
                        style: TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                      ),
                    ],
                  ),
                ),
                _StatusBadge(status: relayPoint.status),
                PopupMenuButton(
                  itemBuilder: (context) => [
                    const PopupMenuItem(value: 'edit', child: Text('Modifier')),
                    const PopupMenuItem(value: 'delete', child: Text('Supprimer')),
                  ],
                  onSelected: (value) {
                    if (value == 'edit') onEdit();
                    if (value == 'delete') onDelete();
                  },
                ),
              ],
            ),
            const Divider(height: 24),
            // Address
            Row(
              children: [
                const Icon(Icons.location_on, size: 16, color: AppTheme.textSecondary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    relayPoint.address,
                    style: const TextStyle(fontSize: 13, color: AppTheme.textSecondary),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            // Capacity
            Wrap(
              spacing: 16,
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
                    const Icon(Icons.person, size: 14, color: AppTheme.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      relayPoint.contactPerson!,
                      style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary),
                    ),
                    const SizedBox(width: 16),
                  ],
                  if (relayPoint.contactPhone != null) ...[
                    const Icon(Icons.phone, size: 14, color: AppTheme.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      relayPoint.contactPhone!,
                      style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary),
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
      case 'active':
        color = AppTheme.successColor;
        label = 'Actif';
        break;
      case 'maintenance':
        color = AppTheme.warningColor;
        label = 'Maintenance';
        break;
      case 'full':
        color = AppTheme.errorColor;
        label = 'Plein';
        break;
      default:
        color = AppTheme.textSecondary;
        label = status;
    }

    return Container(
      margin: const EdgeInsets.only(right: 8),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w500),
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
        color: AppTheme.backgroundLight,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppTheme.textSecondary),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label,
              style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary),
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
