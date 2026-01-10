import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/agency.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';

/// Provider for user's agency
final myAgencyProvider = FutureProvider<Agency?>((ref) async {
  final repository = ref.watch(logisticsRepositoryProvider);
  try {
    return await repository.getMyAgency();
  } catch (e) {
    return null;
  }
});

class MyAgencyScreen extends ConsumerWidget {
  const MyAgencyScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final agencyAsync = ref.watch(myAgencyProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon agence'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: agencyAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppTheme.errorColor),
              const SizedBox(height: 16),
              const Text('Erreur de chargement'),
              ElevatedButton(
                onPressed: () => ref.invalidate(myAgencyProvider),
                child: const Text('Réessayer'),
              ),
            ],
          ),
        ),
        data: (agency) {
          if (agency == null) {
            return _NoAgencyView();
          }
          return _AgencyView(agency: agency);
        },
      ),
    );
  }
}

class _NoAgencyView extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.business_outlined, size: 80, color: AppTheme.textSecondary),
            const SizedBox(height: 24),
            Text(
              'Pas encore d\'agence',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              'Créez votre agence de transport pour commencer à gérer vos transporteurs et points relais.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: AppTheme.textSecondary,
                  ),
            ),
            const SizedBox(height: 32),
            ElevatedButton.icon(
              onPressed: () {
                // Show create agency dialog
                _showCreateAgencyDialog(context, ref);
              },
              icon: const Icon(Icons.add),
              label: const Text('Créer mon agence'),
            ),
          ],
        ),
      ),
    );
  }

  void _showCreateAgencyDialog(BuildContext context, WidgetRef ref) {
    final nameController = TextEditingController();
    final descriptionController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Créer mon agence'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameController,
                decoration: const InputDecoration(labelText: 'Nom de l\'agence *'),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: descriptionController,
                decoration: const InputDecoration(labelText: 'Description'),
                maxLines: 3,
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () async {
              if (nameController.text.trim().isEmpty) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Le nom est requis')),
                );
                return;
              }

              try {
                final repository = ref.read(logisticsRepositoryProvider);
                await repository.registerAgency(RegisterAgencyRequest(
                  name: nameController.text.trim(),
                  description: descriptionController.text.trim().isNotEmpty
                      ? descriptionController.text.trim()
                      : null,
                ));
                ref.invalidate(myAgencyProvider);
                if (context.mounted) Navigator.pop(context);
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Erreur lors de la création'),
                      backgroundColor: AppTheme.errorColor,
                    ),
                  );
                }
              }
            },
            child: const Text('Créer'),
          ),
        ],
      ),
    );
  }
}

class _AgencyView extends StatelessWidget {
  const _AgencyView({required this.agency});

  final Agency agency;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Agency info card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 60,
                        height: 60,
                        decoration: BoxDecoration(
                          color: AppTheme.primaryColor.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.business, color: AppTheme.primaryColor, size: 32),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              agency.name,
                              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                    fontWeight: FontWeight.bold,
                                  ),
                            ),
                            if (agency.description != null) ...[
                              const SizedBox(height: 4),
                              Text(
                                agency.description!,
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                      color: AppTheme.textSecondary,
                                    ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (agency.address != null || agency.email != null || agency.phoneNumber != null) ...[
                    const Divider(height: 32),
                    if (agency.address != null)
                      _InfoRow(icon: Icons.location_on, value: agency.address!),
                    if (agency.email != null)
                      _InfoRow(icon: Icons.email, value: agency.email!),
                    if (agency.phoneNumber != null)
                      _InfoRow(icon: Icons.phone, value: agency.phoneNumber!),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          // Menu items
          _MenuCard(
            icon: Icons.local_shipping,
            title: 'Transporteurs',
            subtitle: 'Gérer les transporteurs de l\'agence',
            onTap: () => context.push(AppRoutes.agencyTransporters),
          ),
          const SizedBox(height: 12),
          _MenuCard(
            icon: Icons.store,
            title: 'Points relais',
            subtitle: 'Gérer les points relais de l\'agence',
            onTap: () => context.push(AppRoutes.agencyRelayPoints),
          ),
          const SizedBox(height: 12),
          _MenuCard(
            icon: Icons.share,
            title: 'Inviter',
            subtitle: 'Générer un lien d\'invitation',
            onTap: () => context.push('${AppRoutes.invitation}?agencyName=${Uri.encodeComponent(agency.name)}'),
          ),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.value});

  final IconData icon;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(icon, size: 18, color: AppTheme.textSecondary),
          const SizedBox(width: 8),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }
}

class _MenuCard extends StatelessWidget {
  const _MenuCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: AppTheme.primaryColor.withOpacity(0.1),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(icon, color: AppTheme.primaryColor),
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right),
        onTap: onTap,
      ),
    );
  }
}

