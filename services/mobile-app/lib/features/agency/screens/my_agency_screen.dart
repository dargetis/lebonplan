import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/api/api_error_handler.dart';
import '../../../app/repositories/logistics_repository.dart';
import '../../../app/models/agency.dart';
import '../../../app/theme/app_theme.dart';
import '../../../app/router/router.dart';
import '../../../app/widgets/app_scaffold.dart';
import '../../../app/widgets/app_drawer.dart';
import '../../../app/widgets/kyc_status_badge.dart';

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
        leading: Builder(
          builder: (context) => IconButton(
            icon: const Icon(Icons.menu),
            onPressed: () => Scaffold.of(context).openDrawer(),
          ),
        ),
        actions: [
          if (agencyAsync.hasValue && agencyAsync.value != null)
            IconButton(
              icon: const Icon(Icons.edit_outlined),
              tooltip: 'Modifier l\'agence',
              onPressed: () async {
                final agency = agencyAsync.value!;
                final result = await context.push<bool>(
                  AppRoutes.editAgency,
                  extra: agency,
                );
                if (result == true) ref.invalidate(myAgencyProvider);
              },
            ),
        ],
      ),
      drawer: const AppDrawer(),
      body: agencyAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorStateWidget(
          message: 'Impossible de charger l\'agence',
          onRetry: () => ref.invalidate(myAgencyProvider),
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
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: AppTheme.primaryColor.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.business_outlined,
                size: 64,
                color: AppTheme.primaryLight,
              ),
            ),
            const SizedBox(height: 24),
            const Text(
              'Pas encore d\'agence',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: AppTheme.textLight,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Créez votre agence de transport pour commencer à gérer vos transporteurs et points relais.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppTheme.textLightSecondary),
            ),
            const SizedBox(height: 32),
            ElevatedButton.icon(
              onPressed: () => _showCreateAgencyDialog(context, ref),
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
    final phoneController = TextEditingController();
    final emailController = TextEditingController();
    final addressController = TextEditingController();
    final cityController = TextEditingController();
    final licenseController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: AppTheme.surfaceDark,
        title: const Text('Créer mon agence', style: TextStyle(color: AppTheme.textLight)),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameController,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: const InputDecoration(labelText: 'Nom de l\'agence *'),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: descriptionController,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: const InputDecoration(labelText: 'Description'),
                maxLines: 3,
              ),
              const SizedBox(height: 16),
              TextField(
                controller: phoneController,
                style: const TextStyle(color: AppTheme.textLight),
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Téléphone *'),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: emailController,
                style: const TextStyle(color: AppTheme.textLight),
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email *'),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: addressController,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: const InputDecoration(labelText: 'Adresse *'),
                maxLines: 2,
              ),
              const SizedBox(height: 16),
              TextField(
                controller: cityController,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: const InputDecoration(labelText: 'Ville *'),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: licenseController,
                style: const TextStyle(color: AppTheme.textLight),
                decoration: const InputDecoration(labelText: 'Numéro de licence *'),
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
              if (nameController.text.trim().isEmpty ||
                  phoneController.text.trim().isEmpty ||
                  emailController.text.trim().isEmpty ||
                  addressController.text.trim().isEmpty ||
                  cityController.text.trim().isEmpty ||
                  licenseController.text.trim().isEmpty) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Tous les champs marqués * sont requis'),
                  ),
                );
                return;
              }

              try {
                final repository = ref.read(logisticsRepositoryProvider);
                await repository.registerAgency(RegisterAgencyRequest(
                  name: nameController.text.trim(),
                  phoneNumber: phoneController.text.trim(),
                  email: emailController.text.trim(),
                  address: addressController.text.trim(),
                  city: cityController.text.trim(),
                  licenseNumber: licenseController.text.trim(),
                  description: descriptionController.text.trim().isNotEmpty
                      ? descriptionController.text.trim()
                      : null,
                ));
                ref.invalidate(myAgencyProvider);
                if (context.mounted) Navigator.pop(context);
              } catch (e) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(ApiErrorHandler.extract(
                        e,
                        fallback: 'Erreur lors de la création de l\'agence.',
                      )),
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
                          color: AppTheme.primaryColor.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.business, color: AppTheme.primaryLight, size: 32),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              agency.name,
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                                color: AppTheme.textLight,
                              ),
                            ),
                            if (agency.description != null) ...[
                              const SizedBox(height: 4),
                              Text(
                                agency.description!,
                                style: const TextStyle(color: AppTheme.textLightSecondary),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (agency.kycStatus != null || !agency.isActive) ...[
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      children: [
                        if (!agency.isActive)
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: AppTheme.errorColor.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.block,
                                    color: AppTheme.errorColor, size: 14),
                                SizedBox(width: 4),
                                Text('Désactivée',
                                    style: TextStyle(
                                        color: AppTheme.errorColor,
                                        fontSize: 12,
                                        fontWeight: FontWeight.w500)),
                              ],
                            ),
                          ),
                        if (agency.kycStatus != null)
                          KycStatusBadge(status: agency.kycStatus),
                      ],
                    ),
                  ],
                  if (agency.address != null || agency.email != null || agency.phoneNumber != null) ...[
                    const Divider(height: 32, color: AppTheme.dividerDark),
                    if (agency.address != null)
                      _InfoRow(icon: Icons.location_on, value: agency.address!),
                    if (agency.city != null)
                      _InfoRow(icon: Icons.location_city, value: agency.city!),
                    if (agency.email != null)
                      _InfoRow(icon: Icons.email, value: agency.email!),
                    if (agency.phoneNumber != null)
                      _InfoRow(icon: Icons.phone, value: agency.phoneNumber!),
                    if (agency.licenseNumber != null)
                      _InfoRow(
                          icon: Icons.credit_card,
                          value: 'Licence : ${agency.licenseNumber}'),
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
            color: AppTheme.primaryLight,
            onTap: () => context.push(AppRoutes.agencyTransporters),
          ),
          const SizedBox(height: 12),
          _MenuCard(
            icon: Icons.store,
            title: 'Points relais',
            subtitle: 'Gérer les points relais de l\'agence',
            color: AppTheme.successColor,
            onTap: () => context.push(AppRoutes.agencyRelayPoints),
          ),
          const SizedBox(height: 12),
          _MenuCard(
            icon: Icons.share,
            title: 'Inviter',
            subtitle: 'Générer un lien d\'invitation',
            color: AppTheme.warningColor,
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
          Icon(icon, size: 18, color: AppTheme.textLightSecondary),
          const SizedBox(width: 8),
          Expanded(
            child: Text(value, style: const TextStyle(color: AppTheme.textLight)),
          ),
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
    this.color,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final iconColor = color ?? AppTheme.primaryLight;
    
    return Card(
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: iconColor.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(icon, color: iconColor),
        ),
        title: Text(
          title,
          style: const TextStyle(fontWeight: FontWeight.w600, color: AppTheme.textLight),
        ),
        subtitle: Text(subtitle, style: const TextStyle(color: AppTheme.textLightSecondary)),
        trailing: const Icon(Icons.chevron_right, color: AppTheme.textLightSecondary),
        onTap: onTap,
      ),
    );
  }
}
