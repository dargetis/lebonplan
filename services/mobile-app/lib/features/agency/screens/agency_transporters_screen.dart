import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/models.dart';
import '../../../app/theme/app_theme.dart';
import 'my_agency_screen.dart';

/// Provider for agency transporters
final agencyTransportersProvider = FutureProvider<List<Transporter>>((ref) async {
  final agencyAsync = ref.watch(myAgencyProvider);
  final agency = agencyAsync.valueOrNull;
  if (agency == null) return [];

  final repository = ref.watch(logisticsRepositoryProvider);
  return repository.getAgencyTransporters(agency.id);
});

/// Types de transporteurs disponibles
const List<String> _transporterTypes = ['TAXI', 'MOTO', 'VELO', 'CARGO', 'BUS', 'CAMION'];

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
          onPressed: () => context.pop(),
        ),
      ),
      body: transportersAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
              const SizedBox(height: 16),
              const Text('Erreur de chargement'),
              ElevatedButton(
                onPressed: () => ref.invalidate(agencyTransportersProvider),
                child: const Text('Réessayer'),
              ),
            ],
          ),
        ),
        data: (transporters) {
          if (transporters.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.local_shipping_outlined,
                      size: 64, color: AppTheme.textSecondary),
                  const SizedBox(height: 16),
                  Text(
                    'Aucun transporteur',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: AppTheme.textSecondary,
                        ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Ajoutez votre premier transporteur',
                    style: TextStyle(color: AppTheme.textSecondary),
                  ),
                ],
              ),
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
            final agencyAsync = ref.read(myAgencyProvider);
            final agency = agencyAsync.valueOrNull;
            if (agency == null) return;

            if (transporter == null) {
              await repository.createTransporter(agency.id, data);
            } else {
              await repository.updateTransporter(agency.id, transporter.id, data.toJson());
            }

            ref.invalidate(agencyTransportersProvider);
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

  void _confirmDelete(BuildContext context, WidgetRef ref, Transporter transporter) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Supprimer'),
        content: Text('Voulez-vous vraiment supprimer "${transporter.name}" ?'),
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

                await repository.deleteTransporter(agency.id, transporter.id);
                ref.invalidate(agencyTransportersProvider);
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

/// Formulaire de création/édition de transporteur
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
  late final TextEditingController _representantIdController;
  late final TextEditingController _capacityWeightController;
  late final TextEditingController _capacityHeightController;
  late final TextEditingController _capacityWidthController;
  late final TextEditingController _zonesController;
  late final TextEditingController _phoneController;
  late final TextEditingController _emailController;
  late final TextEditingController _licenseController;
  late final TextEditingController _vehicleInfoController;

  String _selectedType = 'TAXI';

  @override
  void initState() {
    super.initState();
    final t = widget.transporter;
    _nameController = TextEditingController(text: t?.name ?? '');
    _representantIdController = TextEditingController(text: t?.representantId ?? '');
    _capacityWeightController = TextEditingController(text: t?.capacityWeight?.toString() ?? '');
    _capacityHeightController = TextEditingController(text: t?.capacityHeight ?? '');
    _capacityWidthController = TextEditingController(text: t?.capacityWidth ?? '');
    _zonesController = TextEditingController(text: t?.zones ?? '');
    _phoneController = TextEditingController(text: t?.phoneNumber ?? '');
    _emailController = TextEditingController(text: t?.email ?? '');
    _licenseController = TextEditingController(text: t?.licenseNumber ?? '');
    _vehicleInfoController = TextEditingController(text: t?.vehicleInfo ?? '');
    _selectedType = t?.type ?? 'TAXI';
  }

  @override
  void dispose() {
    _nameController.dispose();
    _representantIdController.dispose();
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

    setState(() => _isLoading = true);

    final data = CreateTransporterRequest(
      representantId: _representantIdController.text.trim(),
      name: _nameController.text.trim(),
      type: _selectedType,
      capacityWeight: int.tryParse(_capacityWeightController.text) ?? 0,
      capacityHeight: _capacityHeightController.text.trim(),
      capacityWidth: _capacityWidthController.text.trim(),
      zones: _zonesController.text.trim(),
      phoneNumber: _phoneController.text.trim().isNotEmpty ? _phoneController.text.trim() : null,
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
                      widget.transporter == null ? 'Ajouter un transporteur' : 'Modifier le transporteur',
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
                          hintText: 'Ex: Taxi Express Douala',
                        ),
                        validator: (v) => v?.trim().isEmpty == true ? 'Nom requis' : null,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      DropdownButtonFormField<String>(
                        value: _selectedType,
                        decoration: const InputDecoration(
                          labelText: 'Type *',
                        ),
                        items: _transporterTypes
                            .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                            .toList(),
                        onChanged: (v) => setState(() => _selectedType = v ?? 'TAXI'),
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _representantIdController,
                        decoration: const InputDecoration(
                          labelText: 'ID du représentant *',
                          hintText: 'ID de l\'utilisateur responsable',
                          helperText: 'L\'utilisateur doit avoir le rôle "transporter"',
                        ),
                        validator: (v) => v?.trim().isEmpty == true ? 'ID requis' : null,
                      ),

                      const SizedBox(height: 24),
                      // Section: Capacité
                      _SectionHeader(title: 'Capacité'),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _capacityWeightController,
                              decoration: const InputDecoration(
                                labelText: 'Poids max (g) *',
                                hintText: 'Ex: 50000',
                              ),
                              keyboardType: TextInputType.number,
                              validator: (v) => v?.trim().isEmpty == true ? 'Requis' : null,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _capacityHeightController,
                              decoration: const InputDecoration(
                                labelText: 'Hauteur max (cm) *',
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
                                labelText: 'Largeur max (cm) *',
                                hintText: 'Ex: 100',
                              ),
                              keyboardType: TextInputType.number,
                              validator: (v) => v?.trim().isEmpty == true ? 'Requis' : null,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _zonesController,
                        decoration: const InputDecoration(
                          labelText: 'Zones desservies *',
                          hintText: 'Ex: Douala, Yaoundé, Bafoussam',
                        ),
                        maxLines: 2,
                        validator: (v) => v?.trim().isEmpty == true ? 'Zones requises' : null,
                      ),

                      const SizedBox(height: 24),
                      // Section: Contact
                      _SectionHeader(title: 'Contact'),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _phoneController,
                              decoration: const InputDecoration(
                                labelText: 'Téléphone',
                                hintText: 'Ex: +237 6XX XXX XXX',
                              ),
                              keyboardType: TextInputType.phone,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: TextFormField(
                              controller: _emailController,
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
                      // Section: Véhicule
                      _SectionHeader(title: 'Informations véhicule'),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _licenseController,
                        decoration: const InputDecoration(
                          labelText: 'Numéro de licence',
                          hintText: 'Ex: LIC-2025-001',
                        ),
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _vehicleInfoController,
                        decoration: const InputDecoration(
                          labelText: 'Informations véhicule',
                          hintText: 'Ex: Toyota Hiace 2020, Plaque CE 123 AA',
                        ),
                        maxLines: 2,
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
                            : Text(widget.transporter == null ? 'Ajouter' : 'Modifier'),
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

class _TransporterCard extends StatelessWidget {
  const _TransporterCard({
    required this.transporter,
    required this.onEdit,
    required this.onDelete,
  });

  final Transporter transporter;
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
                    color: AppTheme.infoColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.local_shipping, color: AppTheme.infoColor),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        transporter.name,
                        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        transporter.type,
                        style: TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                      ),
                    ],
                  ),
                ),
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
            // Details
            Wrap(
              spacing: 16,
              runSpacing: 8,
              children: [
                _DetailChip(icon: Icons.scale, label: '${transporter.capacityWeight ?? 0}g'),
                _DetailChip(
                  icon: Icons.straighten,
                  label: '${transporter.capacityHeight ?? 0}x${transporter.capacityWidth ?? 0}cm',
                ),
                if (transporter.zones != null && transporter.zones!.isNotEmpty)
                  _DetailChip(icon: Icons.location_on, label: transporter.zones!),
              ],
            ),
            if (transporter.phoneNumber != null || transporter.email != null) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  if (transporter.phoneNumber != null) ...[
                    const Icon(Icons.phone, size: 14, color: AppTheme.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      transporter.phoneNumber!,
                      style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary),
                    ),
                    const SizedBox(width: 16),
                  ],
                  if (transporter.email != null) ...[
                    const Icon(Icons.email, size: 14, color: AppTheme.textSecondary),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        transporter.email!,
                        style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary),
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
