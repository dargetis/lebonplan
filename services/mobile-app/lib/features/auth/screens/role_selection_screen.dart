import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../app/providers/auth_provider.dart';
import '../../../app/theme/app_theme.dart';

class RoleSelectionScreen extends ConsumerWidget {
  const RoleSelectionScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final roles = authState.mobileRoles;
    final email = authState.user?.email ?? '';
    final isLoading = authState.isLoading;

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const SizedBox(height: 32),

              Image.asset(
                'assets/images/logo.png',
                width: 80,
                height: 80,
              ),
              const SizedBox(height: 24),

              Text(
                'Choisissez votre rôle',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppTheme.textLight,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                'Connecté en tant que $email',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppTheme.textLightSecondary,
                    ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                'Vous avez plusieurs rôles. Sélectionnez celui avec lequel vous souhaitez utiliser l\'application.',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppTheme.textLightSecondary,
                    ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),

              if (isLoading)
                const Expanded(
                  child: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        CircularProgressIndicator(),
                        SizedBox(height: 16),
                        Text(
                          'Vérification du profil...',
                          style: TextStyle(color: AppTheme.textLightSecondary),
                        ),
                      ],
                    ),
                  ),
                )
              else
                Expanded(
                  child: ListView.separated(
                    itemCount: roles.length,
                    separatorBuilder: (context, index) =>
                        const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final role = roles[index];
                      final config = _roleConfig(role);

                      return _RoleCard(
                        role: role,
                        label: config.label,
                        description: config.description,
                        icon: config.icon,
                        color: config.color,
                        onTap: () {
                          ref.read(authProvider.notifier).selectRole(role);
                        },
                      );
                    },
                  ),
                ),

              const SizedBox(height: 16),

              TextButton.icon(
                onPressed:
                    isLoading ? null : () => ref.read(authProvider.notifier).logout(),
                icon: const Icon(Icons.logout, size: 18),
                label: const Text('Se déconnecter'),
                style: TextButton.styleFrom(
                  foregroundColor: AppTheme.textLightSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  _RoleConfig _roleConfig(String role) {
    switch (role) {
      case 'transporter':
        return _RoleConfig(
          label: 'Transporteur',
          description: 'Livrer des colis, scanner des QR codes, gérer vos courses',
          icon: Icons.local_shipping,
          color: AppTheme.accentColor,
        );
      case 'relay_point_representative':
        return _RoleConfig(
          label: 'Point Relais',
          description: 'Réceptionner et distribuer les colis de votre point relais',
          icon: Icons.store,
          color: AppTheme.successColor,
        );
      case 'agency_owner':
        return _RoleConfig(
          label: 'Gestionnaire d\'agence',
          description: 'Gérer votre agence, transporteurs et points relais',
          icon: Icons.business,
          color: AppTheme.primaryColor,
        );
      case 'admin':
        return _RoleConfig(
          label: 'Administrateur',
          description: 'Superviser l\'ensemble de la plateforme',
          icon: Icons.admin_panel_settings,
          color: AppTheme.warningColor,
        );
      default:
        return _RoleConfig(
          label: role,
          description: '',
          icon: Icons.person,
          color: AppTheme.primaryLight,
        );
    }
  }
}

class _RoleConfig {
  const _RoleConfig({
    required this.label,
    required this.description,
    required this.icon,
    required this.color,
  });

  final String label;
  final String description;
  final IconData icon;
  final Color color;
}

class _RoleCard extends StatelessWidget {
  const _RoleCard({
    required this.role,
    required this.label,
    required this.description,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  final String role;
  final String label;
  final String description;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(
          color: color.withValues(alpha: 0.3),
          width: 1.5,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Row(
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(icon, color: color, size: 28),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                            color: AppTheme.textLight,
                          ),
                    ),
                    if (description.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        description,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: AppTheme.textLightSecondary,
                            ),
                      ),
                    ],
                  ],
                ),
              ),
              Icon(Icons.arrow_forward_ios, color: color, size: 18),
            ],
          ),
        ),
      ),
    );
  }
}
